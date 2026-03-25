import { Injectable, Logger } from '@nestjs/common';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { Inject } from '@nestjs/common';
import { eq, and, count, like, or, sql, inArray, isNull, isNotNull } from 'drizzle-orm';
import {
  transportBatchTable,
  transportNodeTable,
  cargoItemTable,
  checkRecordTable,
} from '@server/database/schema';
import type {
  TransportBatchListResp,
  TransportBatchListParams,
  TransportBatchDetailResp,
  CreateTransportBatchReq,
  CreateTransportBatchResp,
  UpdateBatchStatusReq,
  UpdateBatchStatusResp,
  UpdateBatchInfoReq,
  UpdateBatchInfoResp,
  UpdateCargoItemReq,
  UpdateCargoItemResp,
  AddCargoItemReq,
  AddCargoItemResp,
  DeleteCargoItemResp,
  BatchStatus,
  CheckStatus,
  CheckRecordListResp,
  CheckRecordListParams,
  CheckRecordItem,
  CargoItemListResp,
  CargoItemListParams,
  CargoItemDetailResp,
  CargoNodeCheckRecord,
} from '@shared/api.interface';

@Injectable()
export class TransportBatchService {
  private readonly logger = new Logger(TransportBatchService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase
  ) {}

  async getBatchList(params: TransportBatchListParams): Promise<TransportBatchListResp> {
    const { status, keyword, page = 1, pageSize = 20 } = params;
    const offset = (page - 1) * pageSize;

    const conditions = [];
    if (status) {
      conditions.push(eq(transportBatchTable.status, status));
    }
    if (keyword) {
      conditions.push(
        or(
          like(transportBatchTable.name, `%${keyword}%`),
          like(transportBatchTable.batchNo, `%${keyword}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [batches, totalResult] = await Promise.all([
      this.db
        .select()
        .from(transportBatchTable)
        .where(whereClause)
        .orderBy(sql`${transportBatchTable.createdAt} DESC`)
        .limit(pageSize)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(transportBatchTable)
        .where(whereClause),
    ]);

    const batchIds = batches.map((b) => b.id);
    const currentNodeIds = batches
      .map((b) => b.currentNodeId)
      .filter((id): id is string => id !== null);

    const [nodes, cargoCounts, abnormalCounts] = await Promise.all([
      currentNodeIds.length > 0
        ? this.db
            .select()
            .from(transportNodeTable)
            .where(inArray(transportNodeTable.id, currentNodeIds))
        : [],
      batchIds.length > 0
        ? this.db
            .select({
              batchId: cargoItemTable.batchId,
              count: count(),
            })
            .from(cargoItemTable)
            .where(inArray(cargoItemTable.batchId, batchIds))
            .groupBy(cargoItemTable.batchId)
        : [],
      batchIds.length > 0
        ? this.db
            .select({
              batchId: cargoItemTable.batchId,
              count: count(),
            })
            .from(cargoItemTable)
            .where(
              and(
                inArray(cargoItemTable.batchId, batchIds),
                inArray(cargoItemTable.checkStatus, ['damaged', 'lost'])
              )
            )
            .groupBy(cargoItemTable.batchId)
        : [],
    ]);

    const nodeMap = new Map<string, typeof nodes[0]>();
    for (const node of nodes) {
      if (currentNodeIds.includes(node.id)) {
        nodeMap.set(node.id, node);
      }
    }

    const cargoCountMap = new Map<string, number>();
    for (const item of cargoCounts) {
      cargoCountMap.set(item.batchId, item.count);
    }

    const abnormalCountMap = new Map<string, number>();
    for (const item of abnormalCounts) {
      abnormalCountMap.set(item.batchId, item.count);
    }

    const items = batches.map((batch) => {
      const currentNode = batch.currentNodeId
        ? nodeMap.get(batch.currentNodeId)
        : null;
      return {
        id: batch.id,
        batchNo: batch.batchNo,
        name: batch.name,
        currentNodeName: currentNode?.nodeName ?? '-',
        totalCargoCount: cargoCountMap.get(batch.id) ?? 0,
        abnormalCount: abnormalCountMap.get(batch.id) ?? 0,
        status: batch.status as BatchStatus,
        creator: batch.creator ?? '',
        createdAt: batch.createdAt.toISOString(),
      };
    });

    return {
      items,
      total: totalResult[0]?.count ?? 0,
    };
  }

  async createBatch(
    req: CreateTransportBatchReq,
    userId: string
  ): Promise<CreateTransportBatchResp> {
    const [batch] = await this.db
      .insert(transportBatchTable)
      .values({
        batchNo: req.batchNo,
        name: req.name,
        remark: req.remark,
        status: 'pending',
        creator: userId,
      })
      .returning();

    const nodes = await this.db
      .insert(transportNodeTable)
      .values(
        req.nodes.map((node) => ({
          batchId: batch.id,
          nodeName: node.nodeName,
          nodeOrder: node.nodeOrder,
          status: node.nodeOrder === 1 ? 'checking' : 'pending',
          enteredAt: node.nodeOrder === 1 ? new Date() : null,
        }))
      )
      .returning();

    const firstNode = nodes.find((n) => n.nodeOrder === 1);
    if (firstNode) {
      await this.db
        .update(transportBatchTable)
        .set({ currentNodeId: firstNode.id })
        .where(eq(transportBatchTable.id, batch.id));

      if (req.cargoItems.length > 0) {
        await this.db.insert(cargoItemTable).values(
          req.cargoItems.map((cargo) => ({
            batchId: batch.id,
            nodeId: firstNode.id,
            cargoName: cargo.cargoName,
            specification: cargo.specification,
            quantity: cargo.quantity,
            photoUrl: cargo.photoUrls?.map((url) => ({ bucket_id: 'default', file_path: url })) ?? [],
            checkStatus: 'pending',
          }))
        );
      }
    }

    return {
      id: batch.id,
      batchNo: batch.batchNo,
    };
  }

  async getBatchDetail(id: string): Promise<TransportBatchDetailResp | null> {
    const [batch] = await this.db
      .select()
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, id));

    if (!batch) {
      return null;
    }

    const [nodes, cargoItems] = await Promise.all([
      this.db
        .select()
        .from(transportNodeTable)
        .where(eq(transportNodeTable.batchId, id))
        .orderBy(transportNodeTable.nodeOrder),
      this.db
        .select()
        .from(cargoItemTable)
        .where(eq(cargoItemTable.batchId, id)),
    ]);

    const currentNode = nodes.find((n) => n.id === batch.currentNodeId);

    return {
      id: batch.id,
      batchNo: batch.batchNo,
      name: batch.name,
      status: batch.status as BatchStatus,
      currentNodeName: currentNode?.nodeName ?? '-',
      creator: batch.creator ?? '',
      createdAt: batch.createdAt.toISOString(),
      remark: batch.remark ?? undefined,
      nodes: nodes.map((node) => ({
        id: node.id,
        nodeName: node.nodeName,
        nodeOrder: node.nodeOrder,
        status: node.status as 'pending' | 'checking' | 'completed',
        enteredAt: node.enteredAt?.toISOString(),
        completedAt: node.completedAt?.toISOString(),
      })),
      cargoItems: cargoItems.map((cargo) => ({
        id: cargo.id,
        cargoName: cargo.cargoName,
        specification: cargo.specification ?? undefined,
        quantity: cargo.quantity,
        photoUrls: cargo.photoUrl?.map((p) => p.file_path) ?? undefined,
        checkStatus: cargo.checkStatus as 'pending' | 'normal' | 'damaged' | 'lost',
        checkRemark: cargo.checkRemark ?? undefined,
        checkedBy: cargo.checkedBy ?? undefined,
        checkedAt: cargo.checkedAt?.toISOString(),
      })),
    };
  }

  async updateBatchStatus(
    id: string,
    req: UpdateBatchStatusReq
  ): Promise<UpdateBatchStatusResp> {
    const [updated] = await this.db
      .update(transportBatchTable)
      .set({ status: req.status })
      .where(eq(transportBatchTable.id, id))
      .returning();

    return {
      id: updated.id,
      status: updated.status as BatchStatus,
    };
  }

  async getCheckRecordList(params: CheckRecordListParams): Promise<CheckRecordListResp> {
    const { batchId, nodeId, cargoId, checkStatus, keyword, page = 1, pageSize = 20 } = params;
    const offset = (page - 1) * pageSize;

    const conditions = [];
    if (batchId) {
      conditions.push(eq(checkRecordTable.batchId, batchId));
    }
    if (nodeId) {
      conditions.push(eq(checkRecordTable.nodeId, nodeId));
    }
    if (cargoId) {
      conditions.push(eq(checkRecordTable.cargoId, cargoId));
    }
    if (checkStatus) {
      conditions.push(eq(checkRecordTable.checkStatus, checkStatus));
    }

    let finalWhereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // 如果有关键字，需要关联 cargo_item 表进行查询
    if (keyword) {
      const matchingCargos = await this.db
        .select({ id: cargoItemTable.id })
        .from(cargoItemTable)
        .where(like(cargoItemTable.cargoName, `%${keyword}%`));
      const filteredCargoIds = matchingCargos.map((c) => c.id);
      if (filteredCargoIds.length === 0) {
        return { items: [], total: 0 };
      }
      finalWhereClause = finalWhereClause
        ? and(finalWhereClause, inArray(checkRecordTable.cargoId, filteredCargoIds))
        : inArray(checkRecordTable.cargoId, filteredCargoIds);
    }

    const [records, totalResult] = await Promise.all([
      this.db
        .select()
        .from(checkRecordTable)
        .where(finalWhereClause)
        .orderBy(sql`${checkRecordTable.checkedAt} DESC`)
        .limit(pageSize)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(checkRecordTable)
        .where(finalWhereClause),
    ]);

    // 获取关联的批次、节点、货物信息
    const batchIds = [...new Set(records.map((r) => r.batchId))];
    const nodeIds = [...new Set(records.map((r) => r.nodeId))];
    const cargoIds = [...new Set(records.map((r) => r.cargoId))];

    const [batches, nodes, cargos] = await Promise.all([
      batchIds.length > 0
        ? this.db.select().from(transportBatchTable).where(inArray(transportBatchTable.id, batchIds))
        : [],
      nodeIds.length > 0
        ? this.db.select().from(transportNodeTable).where(inArray(transportNodeTable.id, nodeIds))
        : [],
      cargoIds.length > 0
        ? this.db.select().from(cargoItemTable).where(inArray(cargoItemTable.id, cargoIds))
        : [],
    ]);

    const batchMap = new Map<string, typeof batches[0]>();
    for (const b of batches) batchMap.set(b.id, b);
    const nodeMap = new Map<string, typeof nodes[0]>();
    for (const n of nodes) nodeMap.set(n.id, n);
    const cargoMap = new Map<string, typeof cargos[0]>();
    for (const c of cargos) cargoMap.set(c.id, c);

    const items: CheckRecordItem[] = records.map((record) => {
      const batch = batchMap.get(record.batchId);
      const node = nodeMap.get(record.nodeId);
      const cargo = cargoMap.get(record.cargoId);

      return {
        id: record.id,
        batchId: record.batchId,
        batchName: batch?.name ?? '-',
        batchNo: batch?.batchNo ?? '-',
        nodeId: record.nodeId,
        nodeName: node?.nodeName ?? '-',
        cargoId: record.cargoId,
        cargoName: cargo?.cargoName ?? '-',
        specification: cargo?.specification ?? undefined,
        quantity: cargo?.quantity ?? 0,
        checkStatus: record.checkStatus as 'normal' | 'damaged' | 'lost',
        checkRemark: record.checkRemark ?? undefined,
        checkedBy: record.checkedBy ?? undefined,
        checkedAt: record.checkedAt.toISOString(),
      };
    });

    return {
      items,
      total: totalResult[0]?.count ?? 0,
    };
  }

  async getCargoItemList(params: CargoItemListParams): Promise<CargoItemListResp> {
    const { batchId, checkStatus, keyword, page = 1, pageSize = 20 } = params;
    const offset = (page - 1) * pageSize;

    const conditions = [];
    if (batchId) {
      conditions.push(eq(cargoItemTable.batchId, batchId));
    }
    if (checkStatus) {
      conditions.push(eq(cargoItemTable.checkStatus, checkStatus));
    }
    if (keyword) {
      conditions.push(like(cargoItemTable.cargoName, `%${keyword}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [items, totalResult] = await Promise.all([
      this.db
        .select({
          id: cargoItemTable.id,
          batchId: cargoItemTable.batchId,
          nodeId: cargoItemTable.nodeId,
          cargoName: cargoItemTable.cargoName,
          specification: cargoItemTable.specification,
          quantity: cargoItemTable.quantity,
          photoUrl: cargoItemTable.photoUrl,
          checkStatus: cargoItemTable.checkStatus,
          checkedAt: cargoItemTable.checkedAt,
        })
        .from(cargoItemTable)
        .where(whereClause)
        .orderBy(sql`${cargoItemTable.createdAt} DESC`)
        .limit(pageSize)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(cargoItemTable)
        .where(whereClause),
    ]);

    // 获取关联的批次和节点信息
    const batchIds = [...new Set(items.map((item) => item.batchId))];
    const nodeIds = [...new Set(items.map((item) => item.nodeId).filter(Boolean))];

    const [batches, nodes] = await Promise.all([
      batchIds.length > 0
        ? this.db.select().from(transportBatchTable).where(inArray(transportBatchTable.id, batchIds))
        : [],
      nodeIds.length > 0
        ? this.db.select().from(transportNodeTable).where(inArray(transportNodeTable.id, nodeIds))
        : [],
    ]);

    const batchMap = new Map<string, typeof batches[0]>();
    for (const b of batches) batchMap.set(b.id, b);
    const nodeMap = new Map<string, typeof nodes[0]>();
    for (const n of nodes) nodeMap.set(n.id, n);

    return {
      items: items.map((item) => {
        const batch = batchMap.get(item.batchId);
        const node = nodeMap.get(item.nodeId);
        return {
          id: item.id,
          batchId: item.batchId,
          batchNo: batch?.batchNo ?? '-',
          batchName: batch?.name ?? '-',
          cargoName: item.cargoName,
          specification: item.specification ?? undefined,
          quantity: item.quantity,
          photoUrls: item.photoUrl?.map((p) => p.file_path) ?? undefined,
          currentNodeName: node?.nodeName ?? '-',
          checkStatus: item.checkStatus as CheckStatus,
          checkedAt: item.checkedAt?.toISOString(),
        };
      }),
      total: totalResult[0]?.count ?? 0,
    };
  }

  async getCargoItemDetail(cargoId: string): Promise<CargoItemDetailResp | null> {
    const [cargo] = await this.db
      .select()
      .from(cargoItemTable)
      .where(eq(cargoItemTable.id, cargoId));

    if (!cargo) {
      return null;
    }

    // 获取批次信息
    const [batch] = await this.db
      .select()
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, cargo.batchId));

    // 获取当前节点信息
    const [currentNode] = cargo.nodeId
      ? await this.db
          .select()
          .from(transportNodeTable)
          .where(eq(transportNodeTable.id, cargo.nodeId))
      : [null];

    // 获取该货物在各节点的盘点记录
    const records = await this.db
      .select()
      .from(checkRecordTable)
      .where(eq(checkRecordTable.cargoId, cargoId))
      .orderBy(sql`${checkRecordTable.checkedAt} DESC`);

    // 获取所有相关节点信息
    const nodeIds = [...new Set(records.map((r) => r.nodeId))];
    const nodes = nodeIds.length > 0
      ? await this.db
          .select()
          .from(transportNodeTable)
          .where(inArray(transportNodeTable.id, nodeIds))
      : [];

    const nodeMap = new Map<string, typeof nodes[0]>();
    for (const n of nodes) nodeMap.set(n.id, n);

    const nodeRecords: CargoNodeCheckRecord[] = records.map((record) => {
      const node = nodeMap.get(record.nodeId);
      return {
        nodeId: record.nodeId,
        nodeName: node?.nodeName ?? '-',
        nodeOrder: node?.nodeOrder ?? 0,
        checkStatus: record.checkStatus as 'normal' | 'damaged' | 'lost',
        checkRemark: record.checkRemark ?? undefined,
        checkedBy: record.checkedBy ?? undefined,
        checkedAt: record.checkedAt.toISOString(),
      };
    });

    return {
      id: cargo.id,
      batchId: cargo.batchId,
      batchNo: batch?.batchNo ?? '-',
      batchName: batch?.name ?? '-',
      cargoName: cargo.cargoName,
      specification: cargo.specification ?? undefined,
      quantity: cargo.quantity,
      photoUrls: cargo.photoUrl?.map((p) => p.file_path) ?? undefined,
      currentNodeId: cargo.nodeId ?? undefined,
      currentNodeName: currentNode?.nodeName ?? '-',
      checkStatus: cargo.checkStatus as CheckStatus,
      checkRemark: cargo.checkRemark ?? undefined,
      checkedBy: cargo.checkedBy ?? undefined,
      checkedAt: cargo.checkedAt?.toISOString(),
      nodeRecords,
    };
  }

  // 更新批次基本信息
  async updateBatchInfo(
    id: string,
    req: UpdateBatchInfoReq
  ): Promise<UpdateBatchInfoResp> {
    const [updated] = await this.db
      .update(transportBatchTable)
      .set({
        ...(req.batchNo && { batchNo: req.batchNo }),
        ...(req.name && { name: req.name }),
      })
      .where(eq(transportBatchTable.id, id))
      .returning();

    return {
      id: updated.id,
      batchNo: updated.batchNo,
      name: updated.name,
    };
  }

  // 更新货物信息（仅待发运状态）
  async updateCargoItem(
    cargoId: string,
    req: UpdateCargoItemReq
  ): Promise<UpdateCargoItemResp> {
    // 先检查货物所属批次是否为待发运状态
    const [cargo] = await this.db
      .select({
        id: cargoItemTable.id,
        batchId: cargoItemTable.batchId,
      })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.id, cargoId));

    if (!cargo) {
      throw new Error('货物不存在');
    }

    const [batch] = await this.db
      .select({ status: transportBatchTable.status })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, cargo.batchId));

    if (batch?.status !== 'pending') {
      throw new Error('只有待发运状态的批次才能编辑货物');
    }

    const [updated] = await this.db
      .update(cargoItemTable)
      .set({
        ...(req.cargoName && { cargoName: req.cargoName }),
        ...(req.specification !== undefined && { specification: req.specification }),
        ...(req.quantity !== undefined && { quantity: req.quantity }),
        ...(req.photoUrls && {
          photoUrl: req.photoUrls.map((url) => ({ bucket_id: 'default', file_path: url })),
        }),
      })
      .where(eq(cargoItemTable.id, cargoId))
      .returning();

    return {
      id: updated.id,
      cargoName: updated.cargoName,
      specification: updated.specification ?? undefined,
      quantity: updated.quantity,
      photoUrls: updated.photoUrl?.map((p) => p.file_path) ?? undefined,
    };
  }

  // 新增货物（仅待发运状态）
  async addCargoItem(req: AddCargoItemReq): Promise<AddCargoItemResp> {
    // 检查批次是否为待发运状态
    const [batch] = await this.db
      .select({ status: transportBatchTable.status })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, req.batchId));

    if (!batch) {
      throw new Error('批次不存在');
    }

    if (batch.status !== 'pending') {
      throw new Error('只有待发运状态的批次才能新增货物');
    }

    const [newCargo] = await this.db
      .insert(cargoItemTable)
      .values({
        batchId: req.batchId,
        nodeId: req.nodeId,
        cargoName: req.cargoName,
        specification: req.specification,
        quantity: req.quantity,
        photoUrl: req.photoUrls?.map((url) => ({ bucket_id: 'default', file_path: url })) ?? [],
        checkStatus: 'pending',
      })
      .returning();

    return {
      id: newCargo.id,
      cargoName: newCargo.cargoName,
    };
  }

  // 删除货物（仅待发运状态）
  async deleteCargoItem(cargoId: string): Promise<DeleteCargoItemResp> {
    // 检查货物所属批次是否为待发运状态
    const [cargo] = await this.db
      .select({
        id: cargoItemTable.id,
        batchId: cargoItemTable.batchId,
      })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.id, cargoId));

    if (!cargo) {
      throw new Error('货物不存在');
    }

    const [batch] = await this.db
      .select({ status: transportBatchTable.status })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, cargo.batchId));

    if (batch?.status !== 'pending') {
      throw new Error('只有待发运状态的批次才能删除货物');
    }

    await this.db
      .delete(cargoItemTable)
      .where(eq(cargoItemTable.id, cargoId));

    return {
      id: cargoId,
      success: true,
    };
  }
}
