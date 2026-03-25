import { logger } from '@lark-apaas/client-toolkit/logger';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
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
  NodeOverviewResp,
  PendingCargoListResp,
  PendingCargoListParams,
  SubmitCheckReq,
  SubmitCheckResp,
  CheckRecordListResp,
  CheckRecordListParams,
  CargoItemListResp,
  CargoItemListParams,
  CargoItemDetailResp,
  CheckTaskListResp,
  CheckTaskListParams,
  CheckTaskCargoListResp,
  DashboardStatsResp,
  DashboardOverviewResp,
} from '@shared/api.interface';

// ==================== 批次管理相关 API ====================

export async function getTransportBatchList(params: TransportBatchListParams): Promise<TransportBatchListResp> {
  // 模拟数据
  return {
    items: [
      {
        id: '1',
        batchNo: 'B20241201001',
        name: '测试批次 1',
        currentNodeName: '仓库 A',
        status: 'in_transit',
        totalCargoCount: 10,
        abnormalCount: 0,
        creator: 'admin',
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        batchNo: 'B20241201002',
        name: '测试批次 2',
        currentNodeName: '仓库 B',
        status: 'pending',
        totalCargoCount: 5,
        abnormalCount: 0,
        creator: 'admin',
        createdAt: new Date().toISOString(),
      },
    ],
    total: 2,
  };
}

export async function createTransportBatch(data: CreateTransportBatchReq): Promise<CreateTransportBatchResp> {
  // 模拟数据
  return {
    id: '3',
    batchNo: `B${new Date().toISOString().slice(0, 10).replace(/-/g, '')}003`,
  };
}

export async function getTransportBatchDetail(id: string): Promise<TransportBatchDetailResp> {
  // 模拟数据
  return {
    id,
    batchNo: 'B20241201001',
    name: '测试批次 1',
    currentNodeName: '仓库 A',
    status: 'in_transit',
    remark: '测试批次',
    creator: 'admin',
    createdAt: new Date().toISOString(),
    nodes: [
      {
        id: '1',
        nodeName: '仓库 A',
        nodeOrder: 1,
        status: 'checking',
        enteredAt: new Date().toISOString(),
      },
      {
        id: '2',
        nodeName: '仓库 B',
        nodeOrder: 2,
        status: 'pending',
      },
    ],
    cargoItems: [],
  };
}

export async function updateBatchStatus(id: string, data: UpdateBatchStatusReq): Promise<UpdateBatchStatusResp> {
  // 模拟数据
  return {
    id,
    status: data.status,
  };
}

// ==================== 节点盘点相关 API ====================

export async function getNodeOverview(nodeId: string): Promise<NodeOverviewResp> {
  // 模拟数据
  return {
    id: nodeId,
    nodeName: '仓库 A',
    batchName: '测试批次 1',
    totalCargoCount: 10,
    pendingCount: 5,
    completedCount: 5,
    progress: 50,
  };
}

export async function getPendingCargoList(nodeId: string, params: PendingCargoListParams): Promise<PendingCargoListResp> {
  // 模拟数据
  return {
    items: [
      {
        id: '1',
        cargoName: '货物 1',
        specification: '规格 1',
        quantity: 10,
        photoUrls: [],
        checkStatus: 'pending',
      },
      {
        id: '2',
        cargoName: '货物 2',
        specification: '规格 2',
        quantity: 5,
        photoUrls: [],
        checkStatus: 'pending',
      },
    ],
    total: 2,
  };
}

export async function submitCargoCheck(cargoId: string, data: SubmitCheckReq): Promise<SubmitCheckResp> {
  // 模拟数据
  return {
    id: cargoId,
    checkStatus: data.checkStatus,
    nodeAutoAdvanced: false,
  };
}

// ==================== 盘点记录相关 API ====================

export async function getCheckRecordList(params: CheckRecordListParams): Promise<CheckRecordListResp> {
  // 模拟数据
  return {
    items: [],
    total: 0,
  };
}

// ==================== 货物明细相关 API ====================

export async function getCargoItemList(params: CargoItemListParams): Promise<CargoItemListResp> {
  // 模拟数据
  return {
    items: [
      {
        id: '1',
        batchId: '1',
        batchNo: 'B20241201001',
        batchName: '测试批次 1',
        cargoName: '货物 1',
        specification: '规格 1',
        quantity: 10,
        photoUrls: [],
        currentNodeName: '仓库 A',
        checkStatus: 'normal',
        checkedAt: new Date().toISOString(),
      },
      {
        id: '2',
        batchId: '1',
        batchNo: 'B20241201001',
        batchName: '测试批次 1',
        cargoName: '货物 2',
        specification: '规格 2',
        quantity: 5,
        photoUrls: [],
        currentNodeName: '仓库 A',
        checkStatus: 'pending',
      },
    ],
    total: 2,
  };
}

export async function getCargoItemDetail(id: string): Promise<CargoItemDetailResp> {
  // 模拟数据
  return {
    id,
    batchId: '1',
    batchNo: 'B20241201001',
    batchName: '测试批次 1',
    cargoName: '货物 1',
    specification: '规格 1',
    quantity: 10,
    photoUrls: [],
    currentNodeName: '仓库 A',
    checkStatus: 'normal',
    checkRemark: '正常',
    checkedBy: 'admin',
    checkedAt: new Date().toISOString(),
    nodeRecords: [],
  };
}

// 更新批次信息
export async function updateBatchInfo(id: string, data: UpdateBatchInfoReq): Promise<UpdateBatchInfoResp> {
  // 模拟数据
  return {
    id,
    batchNo: data.batchNo || 'B20241201001',
    name: data.name || '测试批次 1',
  };
}

// 更新货物信息
export async function updateCargoItem(cargoId: string, data: UpdateCargoItemReq): Promise<UpdateCargoItemResp> {
  // 模拟数据
  return {
    id: cargoId,
    cargoName: data.cargoName || '货物 1',
    specification: data.specification,
    quantity: data.quantity || 10,
    photoUrls: data.photoUrls,
  };
}

// 新增货物
export async function addCargoItem(data: AddCargoItemReq): Promise<AddCargoItemResp> {
  // 模拟数据
  return {
    id: '3',
    cargoName: data.cargoName,
  };
}

// 删除货物
export async function deleteCargoItem(cargoId: string): Promise<DeleteCargoItemResp> {
  // 模拟数据
  return {
    id: cargoId,
    success: true,
  };
}

// ==================== 盘点任务相关 API ====================

export async function getCheckTaskList(params: CheckTaskListParams): Promise<CheckTaskListResp> {
  // 模拟数据
  return {
    items: [
      {
        taskId: '1',
        batchId: '1',
        batchNo: 'B20241201001',
        batchName: '测试批次 1',
        nodeId: '1',
        nodeName: '仓库 A',
        nodeOrder: 1,
        nodeStatus: 'checking',
        taskStatus: 'pending',
        totalCargoCount: 10,
        pendingCount: 5,
        completedCount: 5,
        progress: 50,
        enteredAt: new Date().toISOString(),
      },
      {
        taskId: '2',
        batchId: '1',
        batchNo: 'B20241201001',
        batchName: '测试批次 1',
        nodeId: '2',
        nodeName: '仓库 B',
        nodeOrder: 2,
        nodeStatus: 'pending',
        taskStatus: 'pending',
        totalCargoCount: 5,
        pendingCount: 5,
        completedCount: 0,
        progress: 0,
      },
    ],
    total: 2,
  };
}

export async function getCheckTaskCargoItems(taskId: string, page = 1, pageSize = 20): Promise<CheckTaskCargoListResp> {
  // 模拟数据
  return {
    items: [
      {
        id: '1',
        cargoName: '货物 1',
        specification: '规格 1',
        quantity: 10,
        photoUrls: [],
        checkStatus: 'pending',
      },
      {
        id: '2',
        cargoName: '货物 2',
        specification: '规格 2',
        quantity: 5,
        photoUrls: [],
        checkStatus: 'normal',
        checkRemark: '正常',
        checkedBy: 'admin',
        checkedAt: new Date().toISOString(),
      },
    ],
    total: 2,
  };
}

// ==================== 首页统计相关 API ====================

export async function getDashboardStats(): Promise<DashboardStatsResp> {
  // 模拟数据
  return {
    totalBatches: 2,
    inTransitBatches: 1,
    pendingBatches: 1,
    completedBatches: 0,
    totalCargoItems: 15,
    pendingTasks: 2,
    notStartedTasks: 1,
    completedTasks: 0,
    pendingCheckCargo: 10,
    normalCargo: 15,
    abnormalCargo: 0,
    todayChecked: 5,
  };
}

export async function getDashboardOverview(): Promise<DashboardOverviewResp> {
  // 模拟数据
  return {
    recentBatches: [
      {
        id: '1',
        batchNo: 'B20241201001',
        name: '测试批次 1',
        status: 'in_transit',
        currentNodeName: '仓库 A',
        totalCargoCount: 10,
        abnormalCount: 0,
        updatedAt: new Date().toISOString(),
      },
      {
        id: '2',
        batchNo: 'B20241201002',
        name: '测试批次 2',
        status: 'pending',
        currentNodeName: '仓库 B',
        totalCargoCount: 5,
        abnormalCount: 0,
        updatedAt: new Date().toISOString(),
      },
    ],
    urgentTasks: [],
  };
}
