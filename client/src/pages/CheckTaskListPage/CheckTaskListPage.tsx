import { useEffect, useState, useCallback } from 'react';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Badge } from '@client/src/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@client/src/components/ui/tabs';
import {
  ChevronDown,
  ChevronRight,
  Search,
  Package,
  Boxes,
  ClipboardList,
  CheckCircle,
  Calendar,
  User,
  AlertTriangle,
  FileText,
  MapPin,
  Play,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Table, TableProps } from '@lark-apaas/client-toolkit/antd-table';
import { getCheckTaskList, getCheckTaskCargoItems, getTransportBatchList } from '@client/src/api';
import type {
  CheckTaskListItem,
  CheckTaskCargoItem,
  TransportBatchListItem,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { UserDisplay } from '@client/src/components/business-ui/user-display';
import { Progress } from '@client/src/components/ui/progress';

const nodeStatusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: '待开始', color: 'bg-muted text-muted-foreground', icon: Clock },
  checking: { label: '进行中', color: 'bg-primary/10 text-primary', icon: Play },
  completed: { label: '已完成', color: 'bg-status-success-bg text-status-success', icon: CheckCircle },
};

const checkStatusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: '待盘点', color: 'bg-muted text-muted-foreground' },
  normal: { label: '正常', color: 'bg-status-success-bg text-status-success' },
  damaged: { label: '货损', color: 'bg-status-damage-bg text-status-damage' },
  lost: { label: '丢失', color: 'bg-status-damage-bg text-status-damage' },
};

// 可展开的盘点任务行组件
interface ExpandableTaskRowProps {
  task: CheckTaskListItem;
  isExpanded: boolean;
  onToggle: () => void;
  activeTab: 'pending' | 'not_started' | 'completed';
}

function ExpandableTaskRow({ task, isExpanded, onToggle, activeTab }: ExpandableTaskRowProps) {
  const [cargoItems, setCargoItems] = useState<CheckTaskCargoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cargoPage, setCargoPage] = useState(1);
  const [cargoTotal, setCargoTotal] = useState(0);
  const cargoPageSize = 10;

  const nodeConfig = nodeStatusConfig[task.nodeStatus];
  const NodeIcon = nodeConfig.icon;

  // 加载货物明细
  const loadCargoItems = useCallback(async (page: number) => {
    if (!isExpanded) return;
    setLoading(true);
    try {
      const res = await getCheckTaskCargoItems(task.taskId, page, cargoPageSize);
      setCargoItems(res.items);
      setCargoTotal(res.total);
    } catch (error) {
      toast.error('加载货物明细失败');
    } finally {
      setLoading(false);
    }
  }, [task.taskId, isExpanded]);

  useEffect(() => {
    if (isExpanded) {
      loadCargoItems(cargoPage);
    }
  }, [isExpanded, cargoPage, loadCargoItems]);

  // 货物表格列定义
  const cargoColumns: TableProps<CheckTaskCargoItem>['columns'] = [
    {
      title: '货物名称',
      dataIndex: 'cargoName',
      key: 'cargoName',
      width: 180,
      render: (text: string) => (
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-primary" />
          <span className="font-medium">{text}</span>
        </div>
      ),
    },
    {
      title: '规格型号',
      dataIndex: 'specification',
      key: 'specification',
      width: 150,
      render: (text: string) => text || '-',
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 80,
      align: 'center',
      render: (text: number) => <span className="font-medium">{text} 件</span>,
    },
    {
      title: '盘点状态',
      dataIndex: 'checkStatus',
      key: 'checkStatus',
      width: 100,
      align: 'center',
      render: (status: string) => {
        const config = checkStatusConfig[status] || checkStatusConfig.pending;
        return (
          <Badge variant="secondary" className={config.color}>
            {config.label}
          </Badge>
        );
      },
    },
    {
      title: '盘点时间',
      dataIndex: 'checkedAt',
      key: 'checkedAt',
      width: 140,
      render: (text: string) =>
        text ? (
          <div className="flex items-center gap-1 text-muted-foreground text-sm">
            <Calendar className="h-3 w-3" />
            {new Date(text).toLocaleString('zh-CN', {
              month: 'numeric',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        ) : (
          '-'
        ),
    },
    {
      title: '盘点人',
      dataIndex: 'checkedBy',
      key: 'checkedBy',
      width: 120,
      render: (userId: string) =>
        userId ? (
          <div className="flex items-center gap-1">
            <User className="h-3 w-3 text-muted-foreground" />
            <UserDisplay userId={userId} />
          </div>
        ) : (
          '-'
        ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      align: 'center',
      render: (_, record: CheckTaskCargoItem) => (
        <UniversalLink
          to={`/cargo-items/${record.id}`}
          className="text-primary hover:text-primary/80 text-sm font-medium"
        >
          查看
        </UniversalLink>
      ),
    },
  ];

  return (
    <div className="border-b border-border last:border-b-0">
      {/* 任务概览行 */}
      <div
        className="flex items-center gap-4 p-4 hover:bg-accent/50 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        {/* 展开图标 */}
        <button className="p-1 rounded hover:bg-accent">
          {isExpanded ? (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          )}
        </button>

        {/* 批次信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-foreground truncate">
              {task.batchName}
            </span>
            <span className="text-xs text-muted-foreground">{task.batchNo}</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <MapPin className="h-3 w-3" />
              节点 {task.nodeOrder} · {task.nodeName}
            </span>
            <Badge variant="secondary" className={nodeConfig.color}>
              <NodeIcon className="h-3 w-3 mr-1" />
              {nodeConfig.label}
            </Badge>
          </div>
        </div>

        {/* 盘点进度 */}
        <div className="hidden sm:block w-32">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-muted-foreground">进度</span>
            <span className="font-medium">{task.progress}%</span>
          </div>
          <Progress value={task.progress} className="h-2" />
        </div>

        {/* 统计信息 */}
        <div className="hidden md:flex items-center gap-4 text-sm">
          <div className="text-center">
            <div className="font-semibold text-foreground">{task.totalCargoCount}</div>
            <div className="text-xs text-muted-foreground">总货物</div>
          </div>
          {task.pendingCount > 0 && (
            <div className="text-center">
              <div className="font-semibold text-status-pending">{task.pendingCount}</div>
              <div className="text-xs text-muted-foreground">待盘点</div>
            </div>
          )}
          {task.completedCount > 0 && (
            <div className="text-center">
              <div className="font-semibold text-status-success">{task.completedCount}</div>
              <div className="text-xs text-muted-foreground">已盘点</div>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex-shrink-0">
          {activeTab === 'pending' && task.nodeStatus === 'checking' ? (
            <UniversalLink
              to={`/mobile/check?nodeId=${task.nodeId}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <CheckCircle className="h-4 w-4 mr-1.5" />
              盘点
            </UniversalLink>
          ) : activeTab === 'not_started' ? (
            <Badge variant="outline" className="bg-muted text-muted-foreground border-muted-foreground/20">
              <Clock className="h-3 w-3 mr-1" />
              未开始
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-status-success-bg text-status-success border-status-success/20">
              <CheckCircle className="h-3 w-3 mr-1" />
              已完成
            </Badge>
          )}
        </div>
      </div>

      {/* 展开的货物明细 */}
      {isExpanded && (
        <div className="px-4 pb-4 bg-muted/30">
          <div className="pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                <Boxes className="h-4 w-4 text-primary" />
                货物明细 ({cargoTotal})
              </h4>
              {task.taskStatus === 'pending' && (
                <UniversalLink
                  to={`/mobile/check?nodeId=${task.nodeId}`}
                  className="text-sm text-primary hover:text-primary/80 font-medium"
                >
                  前往盘点页面 →
                </UniversalLink>
              )}
            </div>
            <div className="bg-card border border-border rounded-lg overflow-hidden">
              <Table
                columns={cargoColumns}
                dataSource={cargoItems}
                rowKey="id"
                loading={loading}
                scroll={{ x: 900 }}
                pagination={{
                  current: cargoPage,
                  pageSize: cargoPageSize,
                  total: cargoTotal,
                  onChange: setCargoPage,
                  showTotal: (t) => `共 ${t} 条`,
                }}
                locale={{
                  emptyText: (
                    <div className="py-8 text-center text-muted-foreground">
                      暂无货物数据
                    </div>
                  ),
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckTaskListPage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'not_started' | 'completed'>('pending');
  const [tasks, setTasks] = useState<CheckTaskListItem[]>([]);
  const [batches, setBatches] = useState<TransportBatchListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(new Set());

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCheckTaskList({
        batchId: selectedBatchId === 'all' ? undefined : selectedBatchId,
        status: activeTab,
        keyword: keyword || undefined,
        page,
        pageSize,
      });
      setTasks(res.items);
      setTotal(res.total);
      // 切换筛选时清空展开状态
      setExpandedTaskIds(new Set());
    } catch (error) {
      toast.error('加载盘点任务失败');
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedBatchId, keyword, page]);

  const loadBatches = useCallback(async () => {
    try {
      const res = await getTransportBatchList({ page: 1, pageSize: 100 });
      setBatches(res.items);
    } catch (error) {
      // 静默处理
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as 'pending' | 'not_started' | 'completed');
    setPage(1);
  };

  const handleBatchSelect = (batchId: string) => {
    setSelectedBatchId(batchId);
    setPage(1);
  };

  const toggleTaskExpand = (taskId: string) => {
    setExpandedTaskIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen flex-col md:flex-row">
        {/* 左侧批次列表 - 桌面端显示 */}
        <div className="hidden md:flex w-72 border-r border-border bg-card flex-col flex-shrink-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <ClipboardList className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-foreground">选择批次</h2>
                <p className="text-xs text-muted-foreground">筛选盘点任务</p>
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {/* 全部批次选项 */}
            <button
              onClick={() => handleBatchSelect('all')}
              className={`w-full text-left px-3 py-3 rounded-lg transition-colors ${
                selectedBatchId === 'all'
                  ? 'bg-primary/10 border-l-4 border-primary'
                  : 'hover:bg-accent border-l-4 border-transparent'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">全部批次</span>
                {selectedBatchId === 'all' && (
                  <div className="h-2 w-2 rounded-full bg-primary" />
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                查看所有批次的盘点任务
              </p>
            </button>
            {/* 批次列表 */}
            {batches.map((batch) => (
              <button
                key={batch.id}
                onClick={() => handleBatchSelect(batch.id)}
                className={`w-full text-left px-3 py-3 rounded-lg transition-colors ${
                  selectedBatchId === batch.id
                    ? 'bg-primary/10 border-l-4 border-primary'
                    : 'hover:bg-accent border-l-4 border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground truncate pr-2">
                    {batch.name}
                  </span>
                  {selectedBatchId === batch.id && (
                    <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {batch.batchNo}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-muted-foreground">
                    货物: {batch.totalCargoCount}
                  </span>
                  {batch.abnormalCount > 0 && (
                    <span className="text-xs text-status-damage">
                      异常: {batch.abnormalCount}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 右侧内容区 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* 头部 */}
          <div className="p-4 md:p-6 border-b border-border flex-shrink-0">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                <ClipboardList className="h-6 w-6 text-primary" />
                盘点任务
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {selectedBatchId === 'all'
                  ? '查看所有批次的盘点任务'
                  : `${selectedBatch?.batchNo} · ${selectedBatch?.name}`}
              </p>
            </div>
          </div>

          {/* 移动端批次选择器 */}
          <div className="md:hidden p-4 pb-0 border-b border-border">
            <Select value={selectedBatchId} onValueChange={handleBatchSelect}>
              <SelectTrigger className="w-full h-11">
                <SelectValue placeholder="选择批次" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部批次</SelectItem>
                {batches.map((batch) => (
                  <SelectItem key={batch.id} value={batch.id}>
                    <div className="flex flex-col items-start">
                      <span>{batch.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {batch.batchNo}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

              {/* Tab 切换和搜索 */}
          <div className="px-4 md:px-6 pt-4 flex-shrink-0 flex-1 flex flex-col min-h-0">
            <Tabs
              value={activeTab}
              onValueChange={handleTabChange}
              className="w-full flex-1 flex flex-col"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <TabsList className="grid w-full max-w-md grid-cols-3">
                  <TabsTrigger value="pending" className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    待盘点
                  </TabsTrigger>
                  <TabsTrigger value="not_started" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    待开始
                  </TabsTrigger>
                  <TabsTrigger value="completed" className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    已盘点
                  </TabsTrigger>
                </TabsList>

                {/* 搜索框 */}
                <div className="relative max-w-xs w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="搜索批次或节点名称..."
                    value={keyword}
                    onChange={(e) => {
                      setKeyword(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10 h-10"
                  />
                </div>
              </div>

              {/* 任务列表 */}
              <TabsContent value="pending" className="mt-4 overflow-y-auto flex-1">
                <TaskListContent
                  tasks={tasks}
                  loading={loading}
                  total={total}
                  page={page}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  expandedTaskIds={expandedTaskIds}
                  onToggleExpand={toggleTaskExpand}
                  emptyText="暂无待盘点任务"
                  activeTab={activeTab}
                />
              </TabsContent>

              <TabsContent value="not_started" className="mt-4 overflow-y-auto flex-1">
                <TaskListContent
                  tasks={tasks}
                  loading={loading}
                  total={total}
                  page={page}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  expandedTaskIds={expandedTaskIds}
                  onToggleExpand={toggleTaskExpand}
                  emptyText="暂无待开始任务"
                  activeTab={activeTab}
                />
              </TabsContent>

              <TabsContent value="completed" className="mt-4 overflow-y-auto flex-1">
                <TaskListContent
                  tasks={tasks}
                  loading={loading}
                  total={total}
                  page={page}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  expandedTaskIds={expandedTaskIds}
                  onToggleExpand={toggleTaskExpand}
                  emptyText="暂无已盘点任务"
                  activeTab={activeTab}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}

// 任务列表内容组件
interface TaskListContentProps {
  tasks: CheckTaskListItem[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  expandedTaskIds: Set<string>;
  onToggleExpand: (taskId: string) => void;
  emptyText: string;
  activeTab: 'pending' | 'not_started' | 'completed';
}

function TaskListContent({
  tasks,
  loading,
  total,
  page,
  pageSize,
  onPageChange,
  expandedTaskIds,
  onToggleExpand,
  emptyText,
  activeTab,
}: TaskListContentProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-card animate-pulse" />
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-card rounded-xl border border-border">
        <ClipboardList className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">{emptyText}</p>
      </div>
    );
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="divide-y divide-border">
        {tasks.map((task) => (
          <ExpandableTaskRow
            key={task.taskId}
            task={task}
            isExpanded={expandedTaskIds.has(task.taskId)}
            onToggle={() => onToggleExpand(task.taskId)}
            activeTab={activeTab}
          />
        ))}
      </div>

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-border flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            共 {total} 条任务
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              上一页
            </Button>
            <span className="text-sm text-muted-foreground">
              第 {page} / {totalPages} 页
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              下一页
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
