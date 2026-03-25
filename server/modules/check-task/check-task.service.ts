import { Injectable, Logger } from '@nestjs/common';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { Inject } from '@nestjs/common';
import { eq, and, count, like, or, sql, inArray } from 'drizzle-orm';
import {
  transportBatchTable,
  transportNodeTable,
  cargoItemTable,
} from '@server/database/schema';
import type {
  CheckTaskListResp,
  CheckTaskListParams,
  CheckTaskCargoListResp,
} from '@shared/api.interface';

@Injectable()
export class CheckTaskService {
  private readonly logger = new Logger(CheckTaskService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase
  ) {}

  async getCheckTaskList(params: CheckTaskListParams): Promise<CheckTaskListResp> {
    const { batchId, status, keyword, page = 1, pageSize = 20 } = params;
    const offset = (page - 1) * pageSize;

    // 1. 获取批次列表
    const batchConditions = [];
    if (batchId) {
      batchConditions.push(eq(transportBatchTable.id, batchId));
    }
    if (keyword) {
      batchConditions.push(
        or(
          like(transportBatchTable.name, `%${keyword}%`),
          like(transportBatchTable.batchNo, `%${keyword}%`)
        )
      );
    }

    const batchWhereClause = batchConditions.length > 0 ? and(...batchConditions) : undefined;

    const batches = await this.db
      .select({
        id: transportBatchTable.id,
        batchNo: transportBatchTable.batchNo,
        name: transportBatchTable.name,
        currentNodeId: transportBatchTable.currentNodeId,
      })
      .from(transportBatchTable)
      .where(batchWhereClause)
      .orderBy(sql`${transportBatchTable.createdAt} DESC`);

    const batchIds = batches.map((b) => b.id);

    if (batchIds.length === 0) {
      return { items: [], total: 0 };
    }

    // 2. 获取所有节点的基本信息
    let nodeConditions = [inArray(transportNodeTable.batchId, batchIds)];
    const nodes = await this.db
      .select()
      .from(transportNodeTable)
      .where(and(...nodeConditions))
      .orderBy(transportNodeTable.batchId, transportNodeTable.nodeOrder);

    // 3. 根据状态筛选节点
    // status: 'pending' -> 节点状态为 checking（待盘点/进行中）
    // status: 'not_started' -> 节点状态为 pending（待开始）
    // status: 'completed' -> 节点状态为 completed（已盘点）
    let filteredNodes = nodes;
    if (status === 'pending') {
      // 待盘点：只返回checking状态（进行中）
      filteredNodes = nodes.filter((n) => n.status === 'checking');
    } else if (status === 'not_started') {
      // 待开始：只返回pending状态（未开始）
      filteredNodes = nodes.filter((n) => n.status === 'pending');
    } else if (status === 'completed') {
      // 已盘点：返回completed状态
      filteredNodes = nodes.filter((n) => n.status === 'completed');
    }

    const total = filteredNodes.length;

    // 4. 分页
    const pagedNodes = filteredNodes.slice(offset, offset + pageSize);

    // 5. 获取每个节点的货物统计
    const nodeIds = pagedNodes.map((n) => n.id);
    const batchMap = new Map(batches.map((b) => [b.id, b]));

    // 查询每个节点的货物统计
    const cargoStats = await this.db
      .select({
        nodeId: cargoItemTable.nodeId,
        totalCount: count(),
        pendingCount: sql<number>`count(case when ${cargoItemTable.checkStatus} = 'pending' then 1 end)`,
        completedCount: sql<number>`count(case when ${cargoItemTable.checkStatus} != 'pending' then 1 end)`,
      })
      .from(cargoItemTable)
      .where(inArray(cargoItemTable.nodeId, nodeIds))
      .groupBy(cargoItemTable.nodeId);

    const cargoStatsMap = new Map(
      cargoStats.map((s) => [
        s.nodeId,
        {
          totalCount: Number(s.totalCount),
          pendingCount: Number(s.pendingCount),
          completedCount: Number(s.completedCount),
        },
      ])
    );

    // 6. 组装结果
    const items = pagedNodes.map((node) => {
      const batch = batchMap.get(node.batchId)!;
      const stats = cargoStatsMap.get(node.id) ?? {
        totalCount: 0,
        pendingCount: 0,
        completedCount: 0,
      };
      const progress =
        stats.totalCount > 0
          ? Math.round((stats.completedCount / stats.totalCount) * 100)
          : 0;

      return {
        taskId: node.id,
        batchId: node.batchId,
        batchNo: batch.batchNo,
        batchName: batch.name,
        nodeId: node.id,
        nodeName: node.nodeName,
        nodeOrder: node.nodeOrder,
        nodeStatus: node.status as 'pending' | 'checking' | 'completed',
        taskStatus:
          node.status === 'completed'
            ? ('completed' as const)
            : ('pending' as const),
        totalCargoCount: stats.totalCount,
        pendingCount: stats.pendingCount,
        completedCount: stats.completedCount,
        progress,
        enteredAt: node.enteredAt?.toISOString(),
        completedAt: node.completedAt?.toISOString(),
      };
    });

    return {
      items,
      total,
    };
  }

  async getCheckTaskCargoItems(
    nodeId: string,
    page = 1,
    pageSize = 20
  ): Promise<CheckTaskCargoListResp> {
    const offset = (page - 1) * pageSize;

    const [items, totalResult] = await Promise.all([
      this.db
        .select()
        .from(cargoItemTable)
        .where(eq(cargoItemTable.nodeId, nodeId))
        .orderBy(cargoItemTable.cargoName)
        .limit(pageSize)
        .offset(offset),
      this.db
        .select({ count: count() })
        .from(cargoItemTable)
        .where(eq(cargoItemTable.nodeId, nodeId)),
    ]);

    return {
      items: items.map((item) => ({
        id: item.id,
        cargoName: item.cargoName,
        specification: item.specification ?? undefined,
        quantity: item.quantity,
        photoUrls: item.photoUrl?.map((p) => p.file_path) ?? undefined,
        checkStatus: item.checkStatus as
          | 'pending'
          | 'normal'
          | 'damaged'
          | 'lost',
        checkRemark: item.checkRemark ?? undefined,
        checkedBy: item.checkedBy ?? undefined,
        checkedAt: item.checkedAt?.toISOString(),
      })),
      total: totalResult[0]?.count ?? 0,
    };
  }
}
