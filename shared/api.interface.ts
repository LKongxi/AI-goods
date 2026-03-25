/* 前后端共享的类型 */

// ==================== 通用类型 ====================

export type BatchStatus = 'pending' | 'in_transit' | 'completed';
export type NodeStatus = 'pending' | 'checking' | 'completed';
export type CheckStatus = 'pending' | 'normal' | 'damaged' | 'lost';

// ==================== 运输批次相关接口 ====================

export interface TransportBatchListItem {
  id: string;
  batchNo: string;
  name: string;
  currentNodeName: string;
  totalCargoCount: number;
  abnormalCount: number;
  status: BatchStatus;
  creator: string;
  createdAt: string;
}

export interface TransportBatchListResp {
  items: TransportBatchListItem[];
  total: number;
}

export interface TransportBatchListParams {
  status?: BatchStatus;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTransportBatchNode {
  nodeName: string;
  nodeOrder: number;
}

export interface CreateTransportBatchCargo {
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
}

export interface CreateTransportBatchReq {
  batchNo: string;
  name: string;
  nodes: CreateTransportBatchNode[];
  cargoItems: CreateTransportBatchCargo[];
  remark?: string;
}

export interface CreateTransportBatchResp {
  id: string;
  batchNo: string;
}

export interface TransportBatchNodeDetail {
  id: string;
  nodeName: string;
  nodeOrder: number;
  status: NodeStatus;
  enteredAt?: string;
  completedAt?: string;
}

export interface TransportBatchCargoDetail {
  id: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
  checkStatus: CheckStatus;
  checkRemark?: string;
  checkedBy?: string;
  checkedAt?: string;
  checkPhotoUrl?: string;
  similarityScore?: number;
}

export interface TransportBatchDetailResp {
  id: string;
  batchNo: string;
  name: string;
  status: BatchStatus;
  currentNodeName: string;
  creator: string;
  createdAt: string;
  remark?: string;
  nodes: TransportBatchNodeDetail[];
  cargoItems: TransportBatchCargoDetail[];
}

export interface UpdateBatchStatusReq {
  status: BatchStatus;
}

export interface UpdateBatchStatusResp {
  id: string;
  status: BatchStatus;
}

// 更新批次基本信息请求
export interface UpdateBatchInfoReq {
  batchNo?: string;
  name?: string;
}

export interface UpdateBatchInfoResp {
  id: string;
  batchNo: string;
  name: string;
}

// 更新货物请求（待发运状态可编辑）
export interface UpdateCargoItemReq {
  cargoName?: string;
  specification?: string;
  quantity?: number;
  photoUrls?: string[];
}

export interface UpdateCargoItemResp {
  id: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
}

// 新增货物请求（待发运状态）
export interface AddCargoItemReq {
  batchId: string;
  nodeId: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
}

export interface AddCargoItemResp {
  id: string;
  cargoName: string;
}

// 删除货物响应
export interface DeleteCargoItemResp {
  id: string;
  success: boolean;
}

// ==================== 运输节点盘点相关接口 ====================

export interface NodeOverviewResp {
  id: string;
  nodeName: string;
  batchName: string;
  totalCargoCount: number;
  pendingCount: number;
  completedCount: number;
  progress: number;
}

export interface PendingCargoItem {
  id: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
  checkStatus: 'pending';
}

export interface PendingCargoListResp {
  items: PendingCargoItem[];
  total: number;
}

export interface PendingCargoListParams {
  page?: number;
  pageSize?: number;
}

export interface SubmitCheckReq {
  checkStatus: Exclude<CheckStatus, 'pending'>;
  checkRemark?: string;
  photoUrl?: string;
  similarityScore?: number;
  location?: { lat: number; lng: number };
}

export interface SubmitCheckResp {
  id: string;
  checkStatus: CheckStatus;
  nodeAutoAdvanced: boolean;
  nextNodeName?: string;
}

// ==================== 盘点记录相关接口 ====================

export interface CheckRecordItem {
  id: string;
  batchId: string;
  batchName: string;
  batchNo: string;
  nodeId: string;
  nodeName: string;
  cargoId: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  checkStatus: Exclude<CheckStatus, 'pending'>;
  checkRemark?: string;
  checkedBy?: string;
  checkedAt: string;
  checkPhotoUrl?: string;
  similarityScore?: number;
  location?: { lat: number; lng: number };
}

export interface CheckRecordListResp {
  items: CheckRecordItem[];
  total: number;
}

export interface CheckRecordListParams {
  batchId?: string;
  nodeId?: string;
  cargoId?: string;
  checkStatus?: Exclude<CheckStatus, 'pending'>;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

// ==================== 货物明细相关接口 ====================

export interface CargoItemListItem {
  id: string;
  batchId: string;
  batchNo: string;
  batchName: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
  currentNodeName: string;
  checkStatus: CheckStatus;
  checkedAt?: string;
  checkPhotoUrl?: string;
  similarityScore?: number;
}

export interface CargoItemListResp {
  items: CargoItemListItem[];
  total: number;
}

export interface CargoItemListParams {
  batchId?: string;
  checkStatus?: CheckStatus;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CargoNodeCheckRecord {
  nodeId: string;
  nodeName: string;
  nodeOrder: number;
  checkStatus: Exclude<CheckStatus, 'pending'>;
  checkRemark?: string;
  checkedBy?: string;
  checkedAt: string;
}

export interface CargoItemDetailResp {
  id: string;
  batchId: string;
  batchNo: string;
  batchName: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
  currentNodeId?: string;
  currentNodeName: string;
  checkStatus: CheckStatus;
  checkRemark?: string;
  checkedBy?: string;
  checkedAt?: string;
  nodeRecords: CargoNodeCheckRecord[];
}

// ==================== 首页统计相关接口 ====================

export interface DashboardStatsResp {
  totalBatches: number;
  pendingBatches: number;
  inTransitBatches: number;
  completedBatches: number;
  totalCargoItems: number;
  pendingCheckCargo: number;
  normalCargo: number;
  abnormalCargo: number;
  pendingTasks: number;
  notStartedTasks: number;
  completedTasks: number;
  todayChecked: number;
}

export interface DashboardOverviewResp {
  recentBatches: DashboardBatchItem[];
  urgentTasks: DashboardTaskItem[];
}

export interface DashboardBatchItem {
  id: string;
  batchNo: string;
  name: string;
  status: BatchStatus;
  currentNodeName: string;
  totalCargoCount: number;
  abnormalCount: number;
  updatedAt: string;
}

export interface DashboardTaskItem {
  taskId: string;
  batchId: string;
  batchNo: string;
  batchName: string;
  nodeId: string;
  nodeName: string;
  nodeStatus: NodeStatus;
  pendingCount: number;
  totalCargoCount: number;
  progress: number;
}

// ==================== 盘点任务相关接口 ====================

export interface CheckTaskListParams {
  batchId?: string;
  status?: 'pending' | 'not_started' | 'completed';
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface CheckTaskListItem {
  taskId: string;
  batchId: string;
  batchNo: string;
  batchName: string;
  nodeId: string;
  nodeName: string;
  nodeOrder: number;
  nodeStatus: NodeStatus;
  taskStatus: 'pending' | 'completed';
  totalCargoCount: number;
  pendingCount: number;
  completedCount: number;
  progress: number;
  enteredAt?: string;
  completedAt?: string;
}

export interface CheckTaskListResp {
  items: CheckTaskListItem[];
  total: number;
}

export interface CheckTaskCargoItem {
  id: string;
  cargoName: string;
  specification?: string;
  quantity: number;
  photoUrls?: string[];
  checkStatus: CheckStatus;
  checkRemark?: string;
  checkedBy?: string;
  checkedAt?: string;
}

export interface CheckTaskCargoListResp {
  items: CheckTaskCargoItem[];
  total: number;
}
