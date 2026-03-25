# 技术方案

## 开发元信息

- 开发模式：全栈应用
- 涉及层级：[数据库，服务端，前端]

## 页面路由与导航

### 页面路由

- `/` → 批次管理看板页（PC 端管理员入口）
- `/mobile/check` → 移动端盘点作业页（现场人员移动端入口）

### 导航设计

- 导航机制：页面路由
- 导航项：
  - 批次管理

## 业务组件

| 组件 | 来源 | 关联页面 | 对应功能点 |
|------|------|---------|-----------|
| Table | @lark-apaas/client-toolkit/antd-table | 批次管理看板页 | 批次列表展示 |
| UserDisplay | @client/src/components/business-ui/user-display | 批次管理看板页 | 创建人信息展示 |
| TiptapEditorComplete | @client/src/components/business-ui/tiptap-editor | 批次管理看板页 | 批次备注编辑 |
| Streamdown | @client/src/components/ui/streamdown | 批次管理看板页 | 节点流转时间轴展示 |

## 数据模型

### 数据库设计

#### 运输批次表（transport_batch）
用途：存储运输批次基本信息、当前节点及整体状态。
核心字段：
- batch_no: varchar (批次编号，业务唯一标识)
- name: varchar (批次名称)
- current_node_id: uuid (关联 -> transport_node.id，当前所在节点)
- status: varchar ['pending', 'in_transit', 'completed'] (批次整体状态)
- creator: user_profile (创建人)
- remark: text (备注说明)
关联关系：与运输节点表是一对多关系（一个批次包含多个节点）。

#### 运输节点表（transport_node）
用途：存储批次包含的运输节点配置及节点状态。
核心字段：
- batch_id: uuid (关联 -> transport_batch.id)
- node_name: varchar (节点名称，如集港/装船/海运)
- node_order: integer (节点顺序，用于判断流转方向)
- status: varchar ['pending', 'checking', 'completed'] (节点盘点状态)
- entered_at: timestamptz (进入该节点的时间)
- completed_at: timestamptz (完成盘点的时间)
关联关系：与运输批次表是多对一关系，与货物明细表是一对多关系。

#### 货物明细表（cargo_item）
用途：存储批次中每件货物的详细信息及盘点状态。
核心字段：
- batch_id: uuid (关联 -> transport_batch.id)
- node_id: uuid (关联 -> transport_node.id，当前所在节点)
- cargo_name: varchar (货物名称)
- specification: varchar (规格型号)
- quantity: integer (数量)
- photo_url: text (货物照片 URL)
- check_status: varchar ['pending', 'normal', 'damaged', 'lost'] (盘点状态)
- check_remark: text (货损/丢失时的备注说明)
- checked_by: user_profile (盘点人)
- checked_at: timestamptz (盘点完成时间)
关联关系：与运输批次表是多对一关系，与运输节点表是多对一关系。

## 业务模型

### API 设计

#### 批次管理看板页 相关

**页面路径**: /

**功能全景**：
| 功能 | 实现方式 | 说明 |
|------|----------|------|
| 展示批次列表 | API | GET /api/transport-batches |
| 创建运输批次 | API | POST /api/transport-batches |
| 查看批次详情 | API | GET /api/transport-batches/:id |
| 更新批次状态 | API | PATCH /api/transport-batches/:id/status |
| 上传货物照片 | 平台能力 | 前端 dataloom SDK |
| 获取当前用户信息 | 平台能力 | 内置用户系统 |

**所需 API**:
```typescript
// 获取运输批次列表（支持状态筛选和关键词搜索）[领域模型: TransportBatchModel] [对应页面功能: 批次列表展示]
GET /api/transport-batches?status=pending&keyword=xxx&page=1&pageSize=20
Response: {
  items: Array<{
    id: string;
    batchNo: string;
    name: string;
    currentNodeName: string;
    totalCargoCount: number;
    abnormalCount: number;
    status: 'pending' | 'in_transit' | 'completed';
    creator: string;
    createdAt: string;
  }>;
  total: number;
}

// 创建运输批次（包含节点配置和货物信息）[领域模型: TransportBatchModel] [对应页面功能: 创建批次]
POST /api/transport-batches
Request Body: {
  batchNo: string;
  name: string;
  nodes: Array<{
    nodeName: string;
    nodeOrder: number;
  }>;
  cargoItems: Array<{
    cargoName: string;
    specification: string;
    quantity: number;
    photoUrl?: string;
  }>;
  remark?: string;
}
Response: {
  id: string;
  batchNo: string;
}

// 获取批次详情（包含节点列表和货物明细）[领域模型: TransportBatchModel, TransportNodeModel, CargoItemModel] [对应页面功能: 批次详情查看]
GET /api/transport-batches/:id
Response: {
  id: string;
  batchNo: string;
  name: string;
  status: 'pending' | 'in_transit' | 'completed';
  currentNodeName: string;
  creator: string;
  createdAt: string;
  remark?: string;
  nodes: Array<{
    id: string;
    nodeName: string;
    nodeOrder: number;
    status: 'pending' | 'checking' | 'completed';
    enteredAt: string;
    completedAt?: string;
  }>;
  cargoItems: Array<{
    id: string;
    cargoName: string;
    specification: string;
    quantity: number;
    photoUrl?: string;
    checkStatus: 'pending' | 'normal' | 'damaged' | 'lost';
    checkRemark?: string;
    checkedBy?: string;
    checkedAt?: string;
  }>;
}

// 更新批次整体状态 [领域模型: TransportBatchModel] [对应页面功能: 手动变更批次状态]
PATCH /api/transport-batches/:id/status
Request Body: {
  status: 'pending' | 'in_transit' | 'completed';
}
Response: {
  id: string;
  status: 'pending' | 'in_transit' | 'completed';
}
```

#### 移动端盘点作业页 相关

**页面路径**: /mobile/check

**功能全景**：
| 功能 | 实现方式 | 说明 |
|------|----------|------|
| 获取当前节点待盘点货物列表 | API | GET /api/nodes/:id/cargo-items/pending |
| 提交货物盘点结果 | API | POST /api/cargo-items/:id/check |
| 上传盘点凭证照片 | 平台能力 | 前端 dataloom SDK |
| 获取节点概览信息 | API | GET /api/nodes/:id/overview |

**所需 API**:
```typescript
// 获取节点概览信息（待盘点数量、进度等）[领域模型: TransportNodeModel, CargoItemModel] [对应页面功能: 任务概览区]
GET /api/nodes/:id/overview
Response: {
  id: string;
  nodeName: string;
  batchName: string;
  totalCargoCount: number;
  pendingCount: number;
  completedCount: number;
  progress: number; // 百分比 0-100
}

// 获取当前节点待盘点货物列表 [领域模型: CargoItemModel] [对应页面功能: 货物盘点列表]
GET /api/nodes/:id/cargo-items/pending?page=1&pageSize=20
Response: {
  items: Array<{
    id: string;
    cargoName: string;
    specification: string;
    quantity: number;
    photoUrl?: string;
    checkStatus: 'pending';
  }>;
  total: number;
}

// 提交货物盘点结果（触发状态自动流转逻辑）[领域模型: CargoItemModel, TransportNodeModel] [对应页面功能: 盘点操作提交]
POST /api/cargo-items/:id/check
Request Body: {
  checkStatus: 'normal' | 'damaged' | 'lost';
  checkRemark?: string; // 货损/丢失时必填
  photoUrl?: string; // 凭证照片
}
Response: {
  id: string;
  checkStatus: 'normal' | 'damaged' | 'lost';
  nodeAutoAdvanced: boolean; // 是否触发了节点自动流转
  nextNodeName?: string; // 流转后的下一节点名称
}