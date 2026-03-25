import { Injectable, Logger } from '@nestjs/common';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { Inject } from '@nestjs/common';
import { eq, count, sql, desc, and, inArray } from 'drizzle-orm';
import {
  transportBatchTable,
  transportNodeTable,
  cargoItemTable,
  checkRecordTable,
} from '@server/database/schema';
import type {
  DashboardStatsResp,
  DashboardOverviewResp,
} from '@shared/api.interface';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase
  ) {}

  async getDashboardStats(): Promise<DashboardStatsResp> {
    // 批次统计
    const [batchStats] = await this.db
      .select({ count: count() })
      .from(transportBatchTable);

    const [pendingBatchStats] = await this.db
      .select({ count: count() })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.status, 'pending'));

    const [inTransitBatchStats] = await this.db
      .select({ count: count() })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.status, 'in_transit'));

    const [completedBatchStats] = await this.db
      .select({ count: count() })
      .from(transportBatchTable)
      .where(eq(transportBatchTable.status, 'completed'));

    // 货物统计
    const [cargoStats] = await this.db
      .select({ count: count() })
      .from(cargoItemTable);

    const [pendingCargoStats] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.checkStatus, 'pending'));

    const [normalCargoStats] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(eq(cargoItemTable.checkStatus, 'normal'));

    const [abnormalCargoStats] = await this.db
      .select({ count: count() })
      .from(cargoItemTable)
      .where(inArray(cargoItemTable.checkStatus, ['damaged', 'lost']));

    // 任务统计（按节点状态）
    const [pendingTaskStats] = await this.db
      .select({ count: count() })
      .from(transportNodeTable)
      .where(eq(transportNodeTable.status, 'checking'));

    const [notStartedTaskStats] = await this.db
      .select({ count: count() })
      .from(transportNodeTable)
      .where(eq(transportNodeTable.status, 'pending'));

    const [completedTaskStats] = await this.db
      .select({ count: count() })
      .from(transportNodeTable)
      .where(eq(transportNodeTable.status, 'completed'));

    // 今日盘点数
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [todayCheckedStats] = await this.db
      .select({ count: count() })
      .from(checkRecordTable)
      .where(
        sql`${checkRecordTable.checkedAt} >= ${today.toISOString()}`
      );

    return {
      totalBatches: batchStats?.count ?? 0,
      pendingBatches: pendingBatchStats?.count ?? 0,
      inTransitBatches: inTransitBatchStats?.count ?? 0,
      completedBatches: completedBatchStats?.count ?? 0,
      totalCargoItems: cargoStats?.count ?? 0,
      pendingCheckCargo: pendingCargoStats?.count ?? 0,
      normalCargo: normalCargoStats?.count ?? 0,
      abnormalCargo: abnormalCargoStats?.count ?? 0,
      pendingTasks: pendingTaskStats?.count ?? 0,
      notStartedTasks: notStartedTaskStats?.count ?? 0,
      completedTasks: completedTaskStats?.count ?? 0,
      todayChecked: todayCheckedStats?.count ?? 0,
    };
  }

  async getDashboardOverview(): Promise<DashboardOverviewResp> {
    // 最近批次（按更新时间倒序，取5个）
    const recentBatches = await this.db
      .select()
      .from(transportBatchTable)
      .orderBy(desc(transportBatchTable.updatedAt))
      .limit(5);

    const batchIds = recentBatches.map((b) => b.id);
    const currentNodeIds = recentBatches
      .map((b) => b.currentNodeId)
      .filter((id): id is string => id !== null);

    // 获取批次相关的节点和货物统计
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

    const nodeMap = new Map<string, typeof nodes[0]>(
      nodes.map((n) => [n.id, n] as [string, typeof nodes[0]])
    );
    const cargoCountMap = new Map<string, number>(
      cargoCounts.map((c) => [c.batchId, Number(c.count)] as [string, number])
    );
    const abnormalCountMap = new Map<string, number>(
      abnormalCounts.map((c) => [c.batchId, Number(c.count)] as [string, number])
    );

    const batchItems = recentBatches.map((batch) => {
      const currentNode = batch.currentNodeId
        ? nodeMap.get(batch.currentNodeId)
        : undefined;
      return {
        id: batch.id,
        batchNo: batch.batchNo,
        name: batch.name,
        status: batch.status as 'pending' | 'in_transit' | 'completed',
        currentNodeName: currentNode ? currentNode.nodeName : '-',
        totalCargoCount: cargoCountMap.get(batch.id) ?? 0,
        abnormalCount: abnormalCountMap.get(batch.id) ?? 0,
        updatedAt: batch.updatedAt.toISOString(),
      };
    });

    // 紧急盘点任务（checking状态的节点，取5个）
    const urgentNodes = await this.db
      .select()
      .from(transportNodeTable)
      .where(eq(transportNodeTable.status, 'checking'))
      .orderBy(transportNodeTable.nodeOrder)
      .limit(5);

    const urgentBatchIds = urgentNodes.map((n) => n.batchId);
    const urgentNodeIds = urgentNodes.map((n) => n.id);

    // 获取相关批次信息
    const urgentBatches = urgentBatchIds.length > 0
      ? await this.db
          .select({
            id: transportBatchTable.id,
            batchNo: transportBatchTable.batchNo,
            name: transportBatchTable.name,
          })
          .from(transportBatchTable)
          .where(inArray(transportBatchTable.id, urgentBatchIds))
      : [];

    const batchInfoMap = new Map(urgentBatches.map((b) => [b.id, b]));

    // 获取任务货物统计
    const taskCargoStats = urgentNodeIds.length > 0
      ? await this.db
          .select({
            nodeId: cargoItemTable.nodeId,
            totalCount: count(),
            pendingCount: sql<number>`count(case when ${cargoItemTable.checkStatus} = 'pending' then 1 end)`,
          })
          .from(cargoItemTable)
          .where(inArray(cargoItemTable.nodeId, urgentNodeIds))
          .groupBy(cargoItemTable.nodeId)
      : [];

    const taskCargoMap = new Map(
      taskCargoStats.map((s) => [
        s.nodeId,
        {
          totalCount: Number(s.totalCount),
          pendingCount: Number(s.pendingCount),
        },
      ])
    );

    const taskItems = urgentNodes.map((node) => {
      const batch = batchInfoMap.get(node.batchId)!;
      const stats = taskCargoMap.get(node.id) ?? {
        totalCount: 0,
        pendingCount: 0,
      };
      const progress =
        stats.totalCount > 0
          ? Math.round(((stats.totalCount - stats.pendingCount) / stats.totalCount) * 100)
          : 0;

      return {
        taskId: node.id,
        batchId: node.batchId,
        batchNo: batch.batchNo,
        batchName: batch.name,
        nodeId: node.id,
        nodeName: node.nodeName,
        nodeStatus: node.status as 'pending' | 'checking' | 'completed',
        pendingCount: stats.pendingCount,
        totalCargoCount: stats.totalCount,
        progress,
      };
    });

    return {
      recentBatches: batchItems,
      urgentTasks: taskItems,
    };
  }
}
