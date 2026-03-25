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
  try {
    const response = await axiosForBackend({
      url: '/api/transport-batches',
      method: 'GET',
      params,
    });
    return response.data;
  } catch (error) {
    logger.error('获取批次列表失败', error);
    throw error;
  }
}

export async function createTransportBatch(data: CreateTransportBatchReq): Promise<CreateTransportBatchResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/transport-batches',
      method: 'POST',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('创建批次失败', error);
    throw error;
  }
}

export async function getTransportBatchDetail(id: string): Promise<TransportBatchDetailResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/${id}`,
      method: 'GET',
    });
    return response.data;
  } catch (error) {
    logger.error('获取批次详情失败', error);
    throw error;
  }
}

export async function updateBatchStatus(id: string, data: UpdateBatchStatusReq): Promise<UpdateBatchStatusResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/${id}/status`,
      method: 'PATCH',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('更新批次状态失败', error);
    throw error;
  }
}

// ==================== 节点盘点相关 API ====================

export async function getNodeOverview(nodeId: string): Promise<NodeOverviewResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/nodes/${nodeId}/overview`,
      method: 'GET',
    });
    return response.data;
  } catch (error) {
    logger.error('获取节点概览失败', error);
    throw error;
  }
}

export async function getPendingCargoList(nodeId: string, params: PendingCargoListParams): Promise<PendingCargoListResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/nodes/${nodeId}/cargo-items/pending`,
      method: 'GET',
      params,
    });
    return response.data;
  } catch (error) {
    logger.error('获取待盘点货物列表失败', error);
    throw error;
  }
}

export async function submitCargoCheck(cargoId: string, data: SubmitCheckReq): Promise<SubmitCheckResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/nodes/cargo-items/${cargoId}/check`,
      method: 'POST',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('提交货物盘点失败', error);
    throw error;
  }
}

// ==================== 盘点记录相关 API ====================

export async function getCheckRecordList(params: CheckRecordListParams): Promise<CheckRecordListResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/transport-batches/check-records/list',
      method: 'GET',
      params,
    });
    return response.data;
  } catch (error) {
    logger.error('获取盘点记录列表失败', error);
    throw error;
  }
}

// ==================== 货物明细相关 API ====================

export async function getCargoItemList(params: CargoItemListParams): Promise<CargoItemListResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/transport-batches/cargo-items/list',
      method: 'GET',
      params,
    });
    return response.data;
  } catch (error) {
    logger.error('获取货物列表失败', error);
    throw error;
  }
}

export async function getCargoItemDetail(id: string): Promise<CargoItemDetailResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/cargo-items/${id}`,
      method: 'GET',
    });
    return response.data;
  } catch (error) {
    logger.error('获取货物详情失败', error);
    throw error;
  }
}

// 更新批次信息
export async function updateBatchInfo(id: string, data: UpdateBatchInfoReq): Promise<UpdateBatchInfoResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/${id}`,
      method: 'PATCH',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('更新批次信息失败', error);
    throw error;
  }
}

// 更新货物信息
export async function updateCargoItem(cargoId: string, data: UpdateCargoItemReq): Promise<UpdateCargoItemResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/cargo-items/${cargoId}`,
      method: 'PATCH',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('更新货物信息失败', error);
    throw error;
  }
}

// 新增货物
export async function addCargoItem(data: AddCargoItemReq): Promise<AddCargoItemResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/transport-batches/cargo-items',
      method: 'POST',
      data,
    });
    return response.data;
  } catch (error) {
    logger.error('新增货物失败', error);
    throw error;
  }
}

// 删除货物
export async function deleteCargoItem(cargoId: string): Promise<DeleteCargoItemResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/transport-batches/cargo-items/${cargoId}`,
      method: 'DELETE',
    });
    return response.data;
  } catch (error) {
    logger.error('删除货物失败', error);
    throw error;
  }
}

// ==================== 盘点任务相关 API ====================

export async function getCheckTaskList(params: CheckTaskListParams): Promise<CheckTaskListResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/check-tasks',
      method: 'GET',
      params,
    });
    return response.data;
  } catch (error) {
    logger.error('获取盘点任务列表失败', error);
    throw error;
  }
}

export async function getCheckTaskCargoItems(taskId: string, page = 1, pageSize = 20): Promise<CheckTaskCargoListResp> {
  try {
    const response = await axiosForBackend({
      url: `/api/check-tasks/${taskId}/cargo-items`,
      method: 'GET',
      params: { page, pageSize },
    });
    return response.data;
  } catch (error) {
    logger.error('获取盘点任务货物列表失败', error);
    throw error;
  }
}

// ==================== 首页统计相关 API ====================

export async function getDashboardStats(): Promise<DashboardStatsResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/dashboard/stats',
      method: 'GET',
    });
    return response.data;
  } catch (error) {
    logger.error('获取首页统计数据失败', error);
    throw error;
  }
}

export async function getDashboardOverview(): Promise<DashboardOverviewResp> {
  try {
    const response = await axiosForBackend({
      url: '/api/dashboard/overview',
      method: 'GET',
    });
    return response.data;
  } catch (error) {
    logger.error('获取首页概览数据失败', error);
    throw error;
  }
}
