import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Button } from '@client/src/components/ui/button';
import { Badge } from '@client/src/components/ui/badge';
import { Progress } from '@client/src/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@client/src/components/ui/tabs';
import {
  Package,
  ClipboardList,
  Boxes,
  CheckCircle,
  Clock,
  AlertTriangle,
  Plus,
  ArrowRight,
  TrendingUp,
  Truck,
  FileText,
  Play,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { getDashboardStats, getDashboardOverview, getCheckTaskList, createTransportBatch } from '@client/src/api';
import type {
  DashboardStatsResp,
  DashboardOverviewResp,
  CheckTaskListItem,
  CreateTransportBatchReq,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import { CreateBatchDialog } from '../BatchManagementPage/components/CreateBatchDialog';
import { useIsMobile } from '@client/src/hooks/use-mobile';

// 统计卡片组件
interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  trend?: string;
  color: 'blue' | 'green' | 'yellow' | 'purple';
}

function StatCard({ title, value, icon: Icon, trend, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-primary/10 text-primary',
    green: 'bg-status-success-bg text-status-success',
    yellow: 'bg-status-pending-bg text-status-pending',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">{title}</p>
            <p className="text-3xl font-bold text-foreground">{value}</p>
            {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
          </div>
          <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// 快捷操作按钮组件
interface QuickActionButtonProps {
  icon: React.ElementType;
  label: string;
  description: string;
  to?: string;
  onClick?: () => void;
  color: string;
}

function QuickActionButton({ icon: Icon, label, description, to, onClick, color }: QuickActionButtonProps) {
  const content = (
    <>
      <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
        <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white truncate">{label}</p>
        <p className="text-xs sm:text-sm text-white/80 truncate">{description}</p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-white/60 group-hover:translate-x-1 transition-transform" />
    </>
  );

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl ${color} hover:opacity-90 transition-opacity group w-full text-left`}
      >
        {content}
      </button>
    );
  }

  return (
    <UniversalLink
      to={to || '/'}
      className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl ${color} hover:opacity-90 transition-opacity group`}
    >
      {content}
    </UniversalLink>
  );
}

// 批次状态徽章
function BatchStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    pending: { label: '待发货', className: 'bg-muted text-muted-foreground' },
    in_transit: { label: '运输中', className: 'bg-primary/10 text-primary' },
    completed: { label: '已完成', className: 'bg-status-success-bg text-status-success' },
  };
  const cfg = config[status] || config.pending;
  return <Badge variant="secondary" className={cfg.className}>{cfg.label}</Badge>;
}

// 节点状态徽章
function NodeStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string; icon: typeof Clock }> = {
    pending: { label: '待开始', className: 'bg-muted text-muted-foreground', icon: Clock },
    checking: { label: '进行中', className: 'bg-primary/10 text-primary', icon: Play },
    completed: { label: '已完成', className: 'bg-status-success-bg text-status-success', icon: CheckCircle },
  };
  const cfg = config[status] || config.pending;
  const Icon = cfg.icon;
  return (
    <Badge variant="secondary" className={cfg.className}>
      <Icon className="h-3 w-3 mr-1" />
      {cfg.label}
    </Badge>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResp | null>(null);
  const [overview, setOverview] = useState<DashboardOverviewResp | null>(null);
  const [tasks, setTasks] = useState<CheckTaskListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTaskTab, setActiveTaskTab] = useState<'pending' | 'not_started' | 'completed'>('pending');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const handleCreateSubmit = async (data: CreateTransportBatchReq) => {
    try {
      await createTransportBatch(data);
      toast.success('批次创建成功');
      setCreateDialogOpen(false);
      loadData();
    } catch (error) {
      toast.error('批次创建失败');
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, overviewData] = await Promise.all([
        getDashboardStats(),
        getDashboardOverview(),
      ]);
      setStats(statsData);
      setOverview(overviewData);
    } catch (error) {
      toast.error('加载首页数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTasks = useCallback(async (status: 'pending' | 'not_started' | 'completed') => {
    try {
      const res = await getCheckTaskList({
        status,
        page: 1,
        pageSize: 5,
      });
      setTasks(res.items);
    } catch (error) {
      toast.error('加载盘点任务失败');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadTasks(activeTaskTab);
  }, [activeTaskTab, loadTasks]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="h-8 w-48 bg-card animate-pulse rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-card animate-pulse rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 h-64 bg-card animate-pulse rounded-xl" />
            <div className="lg:col-span-2 h-64 bg-card animate-pulse rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
        {/* 页面标题 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" />
              工作台
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              欢迎回来， here's what's happening today
            </p>
          </div>
          <CanRole roles={['admin', 'operator']}>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              新建批次
            </Button>
          </CanRole>
        </div>

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="批次总数"
            value={stats?.totalBatches ?? 0}
            icon={Package}
            color="blue"
            trend={`运输中: ${stats?.inTransitBatches ?? 0}`}
          />
          <StatCard
            title="进行中批次"
            value={stats?.inTransitBatches ?? 0}
            icon={Truck}
            color="green"
            trend={`待发货: ${stats?.pendingBatches ?? 0}`}
          />
          <StatCard
            title="待盘点货物"
            value={stats?.pendingCheckCargo ?? 0}
            icon={AlertTriangle}
            color="yellow"
            trend={`异常: ${stats?.abnormalCargo ?? 0}`}
          />
          <StatCard
            title="今日盘点"
            value={stats?.todayChecked ?? 0}
            icon={CheckCircle}
            color="purple"
            trend="今日已完成"
          />
        </div>

        {/* 快捷操作 + 批次概览 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 快捷操作 */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                快捷操作
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <CanRole roles={['admin', 'operator']}>
                <QuickActionButton
                  icon={Plus}
                  label="新建批次"
                  description="创建新的运输批次"
                  onClick={() => setCreateDialogOpen(true)}
                  color="bg-primary"
                />
              </CanRole>
              <QuickActionButton
                icon={ClipboardList}
                label="盘点任务"
                description={`${stats?.pendingTasks ?? 0} 个待盘点任务`}
                to="/check-tasks"
                color="bg-status-pending"
              />
              <QuickActionButton
                icon={Boxes}
                label="货物明细"
                description="查看所有货物状态"
                to="/cargo-items"
                color="bg-status-success"
              />
            </CardContent>
          </Card>

          {/* 当前运输批次概览 */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Truck className="h-5 w-5 text-primary" />
                当前运输批次
              </CardTitle>
              <UniversalLink
                to="/"
                className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
              >
                查看全部
                <ArrowRight className="h-4 w-4" />
              </UniversalLink>
            </CardHeader>
            <CardContent>
              {overview?.recentBatches && overview.recentBatches.length > 0 ? (
                <div className="space-y-3">
                  {overview.recentBatches.map((batch) => (
                    <div
                      key={batch.id}
                      onClick={() => navigate(`/batches/${batch.id}`)}
                      className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Package className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground truncate">
                              {batch.name}
                            </span>
                            <BatchStatusBadge status={batch.status} />
                          </div>
                          <span className="text-xs text-muted-foreground sm:hidden">{batch.batchNo}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground pl-[52px] sm:pl-0 sm:ml-auto">
                        <span className="truncate">节点: {batch.currentNodeName}</span>
                        <span className="hidden sm:inline">·</span>
                        <span>货物: {batch.totalCargoCount}</span>
                        {batch.abnormalCount > 0 && (
                          <>
                            <span className="hidden sm:inline">·</span>
                            <span className="text-status-damage">
                              异常: {batch.abnormalCount}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>暂无运输批次</p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => setCreateDialogOpen(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    创建第一个批次
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 盘点任务概览 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              盘点任务概览
            </CardTitle>
            <UniversalLink
              to="/check-tasks"
              className="text-sm text-primary hover:text-primary/80 flex items-center gap-1"
            >
              查看更多
              <ArrowRight className="h-4 w-4" />
            </UniversalLink>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTaskTab} onValueChange={(v) => setActiveTaskTab(v as typeof activeTaskTab)}>
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="pending" className="flex items-center justify-center gap-1 px-1 sm:px-3">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="hidden sm:inline">待盘点</span>
                  <span className="sm:hidden">待盘</span>
                  <Badge variant="secondary" className="ml-0.5 sm:ml-1 text-[10px] sm:text-xs px-1 sm:px-2 bg-primary/10 text-primary">
                    {stats?.pendingTasks ?? 0}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="not_started" className="flex items-center justify-center gap-1 px-1 sm:px-3">
                  <Clock className="h-4 w-4" />
                  <span className="hidden sm:inline">待开始</span>
                  <span className="sm:hidden">未开</span>
                  <Badge variant="secondary" className="ml-0.5 sm:ml-1 text-[10px] sm:text-xs px-1 sm:px-2 bg-muted text-muted-foreground">
                    {stats?.notStartedTasks ?? 0}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="completed" className="flex items-center justify-center gap-1 px-1 sm:px-3">
                  <CheckCircle className="h-4 w-4" />
                  <span className="hidden sm:inline">已完成</span>
                  <span className="sm:hidden">完成</span>
                  <Badge variant="secondary" className="ml-0.5 sm:ml-1 text-[10px] sm:text-xs px-1 sm:px-2 bg-status-success-bg text-status-success">
                    {stats?.completedTasks ?? 0}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending" className="mt-0">
                <TaskList tasks={tasks} showAction={true} />
              </TabsContent>
              <TabsContent value="not_started" className="mt-0">
                <TaskList tasks={tasks} showAction={false} />
              </TabsContent>
              <TabsContent value="completed" className="mt-0">
                <TaskList tasks={tasks} showAction={false} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* 创建批次弹窗 */}
      <CreateBatchDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateSubmit}
      />
    </div>
  );
}

// 任务列表组件
interface TaskListProps {
  tasks: CheckTaskListItem[];
  showAction: boolean;
}

function TaskList({ tasks, showAction }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>暂无任务</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <div
          key={task.taskId}
          className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-lg hover:bg-accent transition-colors"
        >
          {/* 第一行：图标+名称+状态 */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-foreground truncate">
                  {task.batchName}
                </span>
                <NodeStatusBadge status={task.nodeStatus} />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="hidden sm:inline">{task.batchNo}</span>
                <span className="hidden sm:inline">·</span>
                <span className="truncate">{task.nodeName}</span>
              </div>
            </div>
          </div>

          {/* 第二行：进度+操作 (移动端垂直堆叠) */}
          <div className="flex items-center gap-3 pl-12 sm:pl-0 sm:ml-auto">
            <div className="flex-1 sm:w-32 sm:flex-none">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-muted-foreground sm:hidden">进度</span>
                <span className="font-medium sm:hidden">{task.progress}%</span>
                <span className="text-muted-foreground hidden sm:inline">进度</span>
                <span className="font-medium hidden sm:inline">{task.progress}%</span>
              </div>
              <Progress value={task.progress} className="h-1.5 w-full sm:w-32" />
            </div>
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <span>货物: {task.totalCargoCount}</span>
              {task.pendingCount > 0 && (
                <span className="text-status-pending">
                  待盘点: {task.pendingCount}
                </span>
              )}
            </div>
            {showAction && (
              <UniversalLink
                to={`/mobile/check?nodeId=${task.nodeId}`}
                className="shrink-0 inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                盘点
              </UniversalLink>
            )}
          </div>

          {/* 移动端额外信息 */}
          <div className="flex sm:hidden items-center gap-2 text-xs text-muted-foreground pl-12">
            <span>货物: {task.totalCargoCount}</span>
            {task.pendingCount > 0 && (
              <span className="text-status-pending">
                待盘点: {task.pendingCount}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
