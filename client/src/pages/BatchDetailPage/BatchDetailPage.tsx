import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Badge } from '@client/src/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@client/src/components/ui/dialog';
import {
  ArrowLeft,
  Package,
  CheckCircle,
  Clock,
  ClipboardList,
  AlertTriangle,
  Search,
  Calendar,
  User,
  MapPin,
  Edit,
  Plus,
  Trash2,
  Camera,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Table, TableProps } from '@lark-apaas/client-toolkit/antd-table';
import { getTransportBatchDetail, updateBatchInfo, updateCargoItem, addCargoItem, deleteCargoItem } from '@client/src/api';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import type {
  TransportBatchDetailResp,
  TransportBatchCargoDetail,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { UserDisplay } from '@client/src/components/business-ui/user-display';
import { getDataloom } from '@lark-apaas/client-toolkit/dataloom';
import { getDefaultBucketId } from '@lark-apaas/client-toolkit/tools/storage';
import { logger } from '@lark-apaas/client-toolkit/logger';

const batchStatusConfig: Record<
  string,
  { label: string; color: string; borderColor: string }
> = {
  pending: {
    label: '待发运',
    color: 'bg-status-pending-bg text-status-pending',
    borderColor: 'border-status-pending',
  },
  in_transit: {
    label: '运输中',
    color: 'bg-primary/10 text-primary',
    borderColor: 'border-primary',
  },
  completed: {
    label: '已完成',
    color: 'bg-status-success-bg text-status-success',
    borderColor: 'border-status-success',
  },
};

const nodeStatusConfig: Record<
  string,
  { label: string; icon: typeof CheckCircle; color: string; bgColor: string }
> = {
  pending: {
    label: '待盘点',
    icon: Clock,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted',
  },
  checking: {
    label: '盘点中',
    icon: Package,
    color: 'text-primary',
    bgColor: 'bg-primary',
  },
  completed: {
    label: '已完成',
    icon: CheckCircle,
    color: 'text-status-success',
    bgColor: 'bg-status-success',
  },
};

const checkStatusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: '待盘点', color: 'bg-muted text-muted-foreground' },
  normal: { label: '正常', color: 'bg-status-success-bg text-status-success' },
  damaged: { label: '货损', color: 'bg-status-damage-bg text-status-damage' },
  lost: { label: '丢失', color: 'bg-status-damage-bg text-status-damage' },
};

export default function BatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [batch, setBatch] = useState<TransportBatchDetailResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // 批次编辑状态
  const [editingBatch, setEditingBatch] = useState(false);
  const [editBatchName, setEditBatchName] = useState('');
  const [editBatchNo, setEditBatchNo] = useState('');
  const [savingBatch, setSavingBatch] = useState(false);

  // 货物编辑状态
  const [editingCargo, setEditingCargo] = useState<TransportBatchCargoDetail | null>(null);
  const [editCargoName, setEditCargoName] = useState('');
  const [editCargoSpec, setEditCargoSpec] = useState('');
  const [editCargoQty, setEditCargoQty] = useState(1);
  const [editCargoPhotos, setEditCargoPhotos] = useState<string[]>([]);
  const [savingCargo, setSavingCargo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // 新增货物状态
  const [addingCargo, setAddingCargo] = useState(false);

  // 删除确认状态
  const [deletingCargo, setDeletingCargo] = useState<TransportBatchCargoDetail | null>(null);
  const [newCargoName, setNewCargoName] = useState('');
  const [newCargoSpec, setNewCargoSpec] = useState('');
  const [newCargoQty, setNewCargoQty] = useState(1);
  const [newCargoPhotos, setNewCargoPhotos] = useState<string[]>([]);

  const loadBatchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await getTransportBatchDetail(id);
      setBatch(res);
    } catch (error) {
      toast.error('加载批次详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBatchDetail();
  }, [loadBatchDetail]);

  // 筛选货物数据
  const filteredCargoItems = batch?.cargoItems.filter((item) => {
    const matchKeyword =
      !keyword ||
      item.cargoName.toLowerCase().includes(keyword.toLowerCase()) ||
      (item.specification &&
        item.specification.toLowerCase().includes(keyword.toLowerCase()));
    const matchStatus =
      statusFilter === 'all' || item.checkStatus === statusFilter;
    return matchKeyword && matchStatus;
  });

  // 是否可编辑货物（待发运状态）
  const canEditCargo = batch?.status === 'pending';

  // 保存批次信息
  const handleSaveBatchInfo = async () => {
    if (!id) return;
    if (!editBatchName.trim() || !editBatchNo.trim()) {
      toast.error('批次名称和编号不能为空');
      return;
    }
    setSavingBatch(true);
    try {
      await updateBatchInfo(id, {
        name: editBatchName.trim(),
        batchNo: editBatchNo.trim(),
      });
      toast.success('批次信息更新成功');
      setBatch((prev) =>
        prev ? { ...prev, name: editBatchName.trim(), batchNo: editBatchNo.trim() } : null
      );
      setEditingBatch(false);
    } catch (error) {
      toast.error('更新批次信息失败');
    } finally {
      setSavingBatch(false);
    }
  };

  // 打开批次编辑
  const openBatchEdit = () => {
    if (!batch) return;
    setEditBatchName(batch.name);
    setEditBatchNo(batch.batchNo);
    setEditingBatch(true);
  };

  // 打开货物编辑
  const openCargoEdit = (cargo: TransportBatchCargoDetail) => {
    setEditingCargo(cargo);
    setEditCargoName(cargo.cargoName);
    setEditCargoSpec(cargo.specification || '');
    setEditCargoQty(cargo.quantity);
    setEditCargoPhotos(cargo.photoUrls || []);
  };

  // 保存货物编辑
  const handleSaveCargo = async () => {
    if (!editingCargo) return;
    if (!editCargoName.trim()) {
      toast.error('货物名称不能为空');
      return;
    }
    if (editCargoQty < 1) {
      toast.error('数量必须大于0');
      return;
    }
    setSavingCargo(true);
    try {
      await updateCargoItem(editingCargo.id, {
        cargoName: editCargoName.trim(),
        specification: editCargoSpec.trim() || undefined,
        quantity: editCargoQty,
        photoUrls: editCargoPhotos.length > 0 ? editCargoPhotos : undefined,
      });
      toast.success('货物信息更新成功');
      await loadBatchDetail();
      setEditingCargo(null);
    } catch (error) {
      toast.error('更新货物信息失败');
    } finally {
      setSavingCargo(false);
    }
  };

  // 确认删除货物
  const handleConfirmDelete = async () => {
    if (!deletingCargo) return;
    try {
      await deleteCargoItem(deletingCargo.id);
      toast.success('货物删除成功');
      await loadBatchDetail();
    } catch (error) {
      toast.error('删除货物失败');
    } finally {
      setDeletingCargo(null);
    }
  };

  // 打开新增货物
  const openAddCargo = () => {
    setNewCargoName('');
    setNewCargoSpec('');
    setNewCargoQty(1);
    setNewCargoPhotos([]);
    setAddingCargo(true);
  };

  // 保存新增货物
  const handleSaveNewCargo = async () => {
    if (!batch) return;
    if (!newCargoName.trim()) {
      toast.error('货物名称不能为空');
      return;
    }
    if (newCargoQty < 1) {
      toast.error('数量必须大于0');
      return;
    }
    // 获取第一个节点作为默认节点
    const firstNode = batch.nodes[0];
    if (!firstNode) {
      toast.error('批次没有可用节点');
      return;
    }
    setSavingCargo(true);
    try {
      await addCargoItem({
        batchId: batch.id,
        nodeId: firstNode.id,
        cargoName: newCargoName.trim(),
        specification: newCargoSpec.trim() || undefined,
        quantity: newCargoQty,
        photoUrls: newCargoPhotos.length > 0 ? newCargoPhotos : undefined,
      });
      toast.success('货物添加成功');
      await loadBatchDetail();
      setAddingCargo(false);
    } catch (error) {
      toast.error('添加货物失败');
    } finally {
      setSavingCargo(false);
    }
  };

  // 上传照片
  const handleUploadPhoto = async (file: File, isNew = false) => {
    setUploadingPhoto(true);
    try {
      const dataloom = await getDataloom();
      const { data, error: uploadError } = await dataloom
        .storage
        .from(getDefaultBucketId())
        .uploadFile(file);
      if (uploadError || !data) {
        throw new Error(uploadError?.message || '上传失败');
      }
      if (isNew) {
        setNewCargoPhotos((prev) => [...prev, data.download_url]);
      } else {
        setEditCargoPhotos((prev) => [...prev, data.download_url]);
      }
    } catch (error) {
      logger.error('照片上传失败', error);
      toast.error('照片上传失败');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // 移除照片
  const handleRemovePhoto = (index: number, isNew = false) => {
    if (isNew) {
      setNewCargoPhotos((prev) => prev.filter((_, i) => i !== index));
    } else {
      setEditCargoPhotos((prev) => prev.filter((_, i) => i !== index));
    }
  };

  // 货物表格列定义
  const columns: TableProps<TransportBatchCargoDetail>['columns'] = [
    {
      title: '货物名称',
      dataIndex: 'cargoName',
      key: 'cargoName',
      fixed: 'left',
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
      width: 100,
      align: 'center',
      render: (text: number) => (
        <span className="font-medium">{text} 件</span>
      ),
    },
    {
      title: '盘点状态',
      dataIndex: 'checkStatus',
      key: 'checkStatus',
      width: 120,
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
      width: 160,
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
      fixed: 'right',
      width: canEditCargo ? 180 : 100,
      align: 'center',
      render: (_, record: TransportBatchCargoDetail) => (
        <div className="flex items-center justify-center gap-2">
          <UniversalLink
            to={`/cargo-items/${record.id}`}
            className="text-primary hover:text-primary/80 text-sm font-medium"
          >
            查看
          </UniversalLink>
          {canEditCargo && (
            <>
              <CanRole roles={['admin', 'operator']}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2"
                  onClick={() => openCargoEdit(record)}
                >
                  <Edit className="h-3.5 w-3.5" />
                </Button>
              </CanRole>
              <CanRole roles={['admin']}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-status-damage hover:text-status-damage"
                  onClick={() => setDeletingCargo(record)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CanRole>
            </>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-card rounded-lg" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-64 bg-card rounded-xl" />
              <div className="lg:col-span-2 h-64 bg-card rounded-xl" />
            </div>
            <div className="h-96 bg-card rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">批次不存在或已删除</p>
          <Button onClick={() => navigate('/')} className="mt-4">
            返回列表
          </Button>
        </div>
      </div>
    );
  }

  const statusConfig =
    batchStatusConfig[batch.status] || batchStatusConfig.pending;

  // 统计信息
  const totalCargo = batch.cargoItems.length;
  const abnormalCount = batch.cargoItems.filter(
    (item) => item.checkStatus === 'damaged' || item.checkStatus === 'lost'
  ).length;
  const checkedCount = batch.cargoItems.filter(
    (item) => item.checkStatus !== 'pending'
  ).length;
  const progress = totalCargo > 0 ? Math.round((checkedCount / totalCargo) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 md:p-6 max-w-7xl mx-auto">
        {/* 头部 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="h-10 w-10"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {batch.name}
              </h1>
              <CanRole roles={['admin', 'operator']}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={openBatchEdit}
                >
                  <Edit className="h-4 w-4 text-muted-foreground" />
                </Button>
              </CanRole>
            </div>
            <Badge variant="secondary" className={statusConfig.color}>
              {statusConfig.label}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground sm:ml-16">
            {batch.batchNo}
          </p>
        </div>

        {/* 上部双栏布局 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* 左侧：批次信息卡片 */}
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              批次信息
            </h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">货物总数</p>
                  <p className="text-2xl font-bold text-foreground">
                    {totalCargo}
                  </p>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">异常数量</p>
                  <p
                    className={`text-2xl font-bold ${
                      abnormalCount > 0
                        ? 'text-status-damage'
                        : 'text-foreground'
                    }`}
                  >
                    {abnormalCount}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <CheckCircle className="h-4 w-4" />
                    盘点进度
                  </span>
                  <span className="text-sm font-medium">{progress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {batch.creator && (
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <User className="h-4 w-4" />
                    创建人
                  </span>
                  <UserDisplay userId={batch.creator} />
                </div>
              )}

              <div className="flex items-center justify-between py-2 border-b border-border/50">
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  创建时间
                </span>
                <span className="text-sm">
                  {new Date(batch.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>

              {batch.remark && (
                <div className="pt-2">
                  <p className="text-sm text-muted-foreground mb-1">备注</p>
                  <p className="text-sm text-foreground bg-muted/50 p-3 rounded-lg">
                    {batch.remark}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 右侧：节点流转时间轴 */}
          <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              节点流转
            </h2>
            <div className="space-y-0">
              {batch.nodes.map((node, index) => {
                const config = nodeStatusConfig[node.status];
                const Icon = config.icon;
                const isLast = index === batch.nodes.length - 1;
                return (
                  <div key={node.id} className="relative flex gap-4">
                    {/* 时间轴线 */}
                    {!isLast && (
                      <div className="absolute left-5 top-10 bottom-0 w-0.5 bg-border" />
                    )}
                    {/* 节点图标 */}
                    <div
                      className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full flex-shrink-0 ${
                        node.status === 'completed'
                          ? 'bg-status-success text-white'
                          : node.status === 'checking'
                          ? 'bg-primary text-white'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {/* 节点内容 */}
                    <div className="flex-1 pb-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-foreground">
                            {node.nodeName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {node.status === 'completed' && node.completedAt
                              ? `完成于 ${new Date(
                                  node.completedAt
                                ).toLocaleString('zh-CN')}`
                              : node.status === 'checking'
                              ? '正在进行盘点'
                              : '等待开始'}
                          </p>
                        </div>
                        {node.status === 'checking' && (
                          <UniversalLink
                            to={`/mobile/check?nodeId=${node.id}`}
                            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                          >
                            <ClipboardList className="h-4 w-4 mr-1" />
                            开始盘点
                          </UniversalLink>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 下部货物表格区域 */}
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              货物清单
              <Badge variant="secondary" className="ml-2">
                {filteredCargoItems?.length || 0}
              </Badge>
            </h2>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              {canEditCargo && (
                <CanRole roles={['admin', 'operator']}>
                  <Button onClick={openAddCargo} className="w-full sm:w-auto">
                    <Plus className="h-4 w-4 mr-2" />
                    新增货物
                  </Button>
                </CanRole>
              )}
              <div className="relative w-full sm:w-48">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索货物名称..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="pl-10 h-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-40 h-10">
                  <SelectValue placeholder="全部状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部状态</SelectItem>
                  <SelectItem value="pending">待盘点</SelectItem>
                  <SelectItem value="normal">正常</SelectItem>
                  <SelectItem value="damaged">货损</SelectItem>
                  <SelectItem value="lost">丢失</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Table
            columns={columns}
            dataSource={filteredCargoItems || []}
            rowKey="id"
            loading={loading}
            scroll={{ x: 1200, y: 500 }}
            pagination={{
              pageSize: 10,
              showSizeChanger: false,
              showTotal: (total) => `共 ${total} 条`,
            }}
            locale={{
              emptyText: '暂无货物数据',
            }}
          />
        </div>
      </div>

      {/* 批次信息编辑对话框 */}
      <Dialog open={editingBatch} onOpenChange={setEditingBatch}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>编辑批次信息</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>批次名称</Label>
              <Input
                value={editBatchName}
                onChange={(e) => setEditBatchName(e.target.value)}
                placeholder="请输入批次名称"
              />
            </div>
            <div className="space-y-2">
              <Label>批次编号</Label>
              <Input
                value={editBatchNo}
                onChange={(e) => setEditBatchNo(e.target.value)}
                placeholder="请输入批次编号"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingBatch(false)}>
              取消
            </Button>
            <Button onClick={handleSaveBatchInfo} disabled={savingBatch}>
              {savingBatch ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 货物编辑对话框 */}
      <Dialog open={!!editingCargo} onOpenChange={() => setEditingCargo(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑货物</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>货物名称 <span className="text-status-damage">*</span></Label>
              <Input
                value={editCargoName}
                onChange={(e) => setEditCargoName(e.target.value)}
                placeholder="请输入货物名称"
              />
            </div>
            <div className="space-y-2">
              <Label>规格型号</Label>
              <Input
                value={editCargoSpec}
                onChange={(e) => setEditCargoSpec(e.target.value)}
                placeholder="请输入规格型号"
              />
            </div>
            <div className="space-y-2">
              <Label>数量 <span className="text-status-damage">*</span></Label>
              <Input
                type="number"
                min={1}
                value={editCargoQty}
                onChange={(e) => setEditCargoQty(parseInt(e.target.value) || 1)}
                placeholder="请输入数量"
              />
            </div>
            <div className="space-y-2">
              <Label>货物照片</Label>
              <div className="flex flex-wrap gap-2">
                {editCargoPhotos.map((url, index) => (
                  <div key={index} className="relative">
                    <img
                      src={url}
                      alt={`货物照片${index + 1}`}
                      className="w-20 h-20 object-cover rounded-lg border border-border"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full"
                      onClick={() => handleRemovePhoto(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <label className="flex items-center justify-center w-20 h-20 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadPhoto(file);
                      e.target.value = '';
                    }}
                    disabled={uploadingPhoto}
                  />
                  {uploadingPhoto ? (
                    <span className="text-xs text-muted-foreground">上传中...</span>
                  ) : (
                    <Camera className="h-5 w-5 text-muted-foreground" />
                  )}
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCargo(null)}>
              取消
            </Button>
            <Button onClick={handleSaveCargo} disabled={savingCargo}>
              {savingCargo ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新增货物对话框 */}
      <Dialog open={addingCargo} onOpenChange={setAddingCargo}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>新增货物</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>货物名称 <span className="text-status-damage">*</span></Label>
              <Input
                value={newCargoName}
                onChange={(e) => setNewCargoName(e.target.value)}
                placeholder="请输入货物名称"
              />
            </div>
            <div className="space-y-2">
              <Label>规格型号</Label>
              <Input
                value={newCargoSpec}
                onChange={(e) => setNewCargoSpec(e.target.value)}
                placeholder="请输入规格型号"
              />
            </div>
            <div className="space-y-2">
              <Label>数量 <span className="text-status-damage">*</span></Label>
              <Input
                type="number"
                min={1}
                value={newCargoQty}
                onChange={(e) => setNewCargoQty(parseInt(e.target.value) || 1)}
                placeholder="请输入数量"
              />
            </div>
            <div className="space-y-2">
              <Label>货物照片</Label>
              <div className="flex flex-wrap gap-2">
                {newCargoPhotos.map((url, index) => (
                  <div key={index} className="relative">
                    <img
                      src={url}
                      alt={`货物照片${index + 1}`}
                      className="w-20 h-20 object-cover rounded-lg border border-border"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full"
                      onClick={() => handleRemovePhoto(index, true)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <label className="flex items-center justify-center w-20 h-20 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadPhoto(file, true);
                      e.target.value = '';
                    }}
                    disabled={uploadingPhoto}
                  />
                  {uploadingPhoto ? (
                    <span className="text-xs text-muted-foreground">上传中...</span>
                  ) : (
                    <Camera className="h-5 w-5 text-muted-foreground" />
                  )}
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddingCargo(false)}>
              取消
            </Button>
            <Button onClick={handleSaveNewCargo} disabled={savingCargo}>
              {savingCargo ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <Dialog open={!!deletingCargo} onOpenChange={() => setDeletingCargo(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground">
              确定要删除货物"{deletingCargo?.cargoName}"吗？此操作不可撤销。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingCargo(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
