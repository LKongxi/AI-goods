import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import {
  cargoItemTable,
  checkRecordTable,
  transportBatchTable,
  transportNodeTable,
} from '@server/database/schema';
import { eq, and, count, inArray } from 'drizzle-orm';
import type {
  NodeOverviewResp,
  PendingCargoListResp,
  PendingCargoItem,
  SubmitCheckReq,
  SubmitCheckResp,
  PendingCargoListParams,
} from '@shared/api.interface';

@Injectable()
export class TransportNodeService {
  private readonly logger = new Logger(TransportNodeService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase
  ) {}

  async getNodeOverview(nodeId: string): Promise<NodeOverviewResp | null> {
    const node = await this.db
      .select({
        id: transportNodeTable.id,
        nodeName: transportNodeTable.nodeName,
        batchId: transportNodeTable.batchId,
      })
      .from(transportNodeTable)
      .where(eq(transportNodeTable.id, nodeId))
      .limit(1);

    if (!node[0]) return null;

    const batch = await this.db
      .select({ name: transportBatchTable.name })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, node[0].batchId))
      .limit(1);

    const [totalCount] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.nodeId, nodeId));

    const [pendingCount] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          eq(cargoItemTable.checkStatus, 'pending')
        )
      );

    const [completedCount] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          inArray(cargoItemTable.checkStatus, ['normal', 'damaged', 'lost'])
        )
      );

    const total = totalCount?.count ?? 0;
    const pending = pendingCount?.count ?? 0;
    const completed = completedCount?.count ?? 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      id: node[0].id,
      nodeName: node[0].nodeName,
      batchName: batch[0]?.name ?? '',
      totalCargoCount: total,
      pendingCount: pending,
      completedCount: completed,
      progress,
    };
  }

  async getPendingCargoList(
    nodeId: string,
    params: PendingCargoListParams
  ): Promise<PendingCargoListResp> {
    const { page = 1, pageSize = 20 } = params;
    const offset = (page - 1) * pageSize;

    const items = await this.db
      .select({
        id: cargoItemTable.id,
        cargoName: cargoItemTable.cargoName,
        specification: cargoItemTable.specification,
        quantity: cargoItemTable.quantity,
        photoUrl: cargoItemTable.photoUrl,
      })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          eq(cargoItemTable.checkStatus, 'pending')
        )
      )
      .limit(pageSize)
      .offset(offset);

    const [totalResult] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          eq(cargoItemTable.checkStatus, 'pending')
        )
      );

    const typedItems: PendingCargoItem[] = items.map((item) => ({
      id: item.id,
      cargoName: item.cargoName,
      specification: item.specification ?? undefined,
      quantity: item.quantity,
      photoUrls: item.photoUrl?.map((p) => p.file_path) ?? undefined,
      checkStatus: 'pending' as const,
    }));

    return {
      items: typedItems,
      total: totalResult?.count ?? 0,
    };
  }

  async submitCheck(
    cargoId: string,
    req: SubmitCheckReq,
    userId: string
  ): Promise<SubmitCheckResp> {
    const cargo = await this.db
      .select({
        id: cargoItemTable.id,
        nodeId: cargoItemTable.nodeId,
        batchId: cargoItemTable.batchId,
        checkStatus: cargoItemTable.checkStatus,
      })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.id, cargoId))
      .limit(1);

    if (!cargo[0]) {
      throw new Error('货物不存在');
    }

    if (cargo[0].checkStatus !== 'pending') {
      throw new Error('该货物已完成盘点');
    }

    const now = new Date();
    
    // 构造盘点照片文件对象
    const checkPhotoFile = req.photoUrl
      ? { bucket_id: 'default', file_path: req.photoUrl }
      : undefined;
    
    await this.db
      .update(cargoItemTable)
      .set({
        checkStatus: req.checkStatus,
        checkRemark: req.checkRemark,
        checkedBy: userId,
        checkedAt: now,
        checkPhotoUrl: checkPhotoFile,
        similarityScore: req.similarityScore ?? null,
      })
      .where(eq(cargoItemTable.id, cargoId));

    // 写入盘点记录
    await this.db.insert(checkRecordTable).values({
      batchId: cargo[0].batchId,
      nodeId: cargo[0].nodeId,
      cargoId: cargoId,
      checkStatus: req.checkStatus,
      checkRemark: req.checkRemark,
      checkedBy: userId,
      checkedAt: now,
      checkPhotoUrl: checkPhotoFile,
      similarityScore: req.similarityScore ?? null,
      location: req.location ?? null,
    });

    // 如果批次状态为待发运，自动流转到运输中
    const [batch] = await this.db
      .select({ status: transportBatchTable.status })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.id, cargo[0].batchId))
      .limit(1);

    if (batch?.status === 'pending') {
      await this.db
        .update(transportBatchTable)
        .set({ status: 'in_transit' })
        .where(eq(transportBatchTable.id, cargo[0].batchId));
    }

    const nodeAutoAdvanced = await this.checkAndAdvanceNode(
      cargo[0].nodeId,
      cargo[0].batchId
    );

    let nextNodeName: string | undefined;
    if (nodeAutoAdvanced) {
      const batch = await this.db
        .select({ currentNodeId: transportBatchTable.currentNodeId })
        .from(transportBatchTable)
        .where(eq(transportBatchTable.id, cargo[0].batchId))
        .limit(1);

      if (batch[0]?.currentNodeId) {
        const nextNode = await this.db
          .select({ nodeName: transportNodeTable.nodeName })
          .from(transportNodeTable)
          .where(eq(transportNodeTable.id, batch[0].currentNodeId))
          .limit(1);
        nextNodeName = nextNode[0]?.nodeName;
      }
    }

    return {
      id: cargoId,
      checkStatus: req.checkStatus,
      nodeAutoAdvanced,
      nextNodeName,
    };
  }

  private async checkAndAdvanceNode(
    nodeId: string,
    batchId: string
  ): Promise<boolean> {
    const [pendingCount] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          eq(cargoItemTable.checkStatus, 'pending')
        )
      );

    if (pendingCount?.count !== 0) {
      return false;
    }

    const [pendingInNode] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(
        and(
          eq(cargoItemTable.nodeId, nodeId),
          eq(cargoItemTable.checkStatus, 'pending')
        )
      );

    if ((pendingInNode?.count ?? 0) > 0) {
      return false;
    }

    const now = new Date();
    await this.db
      .update(transportNodeTable)
      .set({
        status: 'completed',
        completedAt: now,
      })
      .where(eq(transportNodeTable.id, nodeId));

    const allNodes = await this.db
      .select({
        id: transportNodeTable.id,
        nodeOrder: transportNodeTable.nodeOrder,
        status: transportNodeTable.status,
      })
      .from(transportNodeTable)
      .where(eq(transportNodeTable.batchId, batchId))
      .orderBy(transportNodeTable.nodeOrder);

    const currentNodeIndex = allNodes.findIndex((n) => n.id === nodeId);
    const nextNode = allNodes[currentNodeIndex + 1];

    if (nextNode) {
      await this.db
        .update(transportNodeTable)
        .set({
          status: 'checking',
          enteredAt: now,
        })
        .where(eq(transportNodeTable.id, nextNode.id));

      // 将所有货物转移到新节点，并重置为待盘点状态
      await this.db
        .update(cargoItemTable)
        .set({
          nodeId: nextNode.id,
          checkStatus: 'pending',
          checkRemark: null,
          checkedBy: null,
          checkedAt: null,
        })
        .where(eq(cargoItemTable.batchId, batchId));

      await this.db
        .update(transportBatchTable)
        .set({
          currentNodeId: nextNode.id,
          status: 'in_transit',
        })
        .where(eq(transportBatchTable.id, batchId));

      return true;
    } else {
      await this.db
        .update(transportBatchTable)
        .set({
          status: 'completed',
        })
        .where(eq(transportBatchTable.id, batchId));

      return true;
    }
  }
}
