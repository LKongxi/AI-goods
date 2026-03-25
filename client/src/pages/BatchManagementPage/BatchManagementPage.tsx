import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Plus, Search, Package } from 'lucide-react';
import { toast } from 'sonner';
import { BatchListCard } from './components/BatchListCard';
import { CreateBatchDialog } from './components/CreateBatchDialog';
import { getTransportBatchList, createTransportBatch } from '@client/src/api';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import type {
  TransportBatchListItem,
  TransportBatchListParams,
  CreateTransportBatchReq,
} from '@shared/api.interface';

export default function BatchManagementPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<TransportBatchListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<TransportBatchListParams>({
    page: 1,
    pageSize: 20,
  });
  const [total, setTotal] = useState(0);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTransportBatchList(params);
      setBatches(res.items);
      setTotal(res.total);
    } catch (error) {
      toast.error('加载批次列表失败');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const handleCreateSubmit = async (data: CreateTransportBatchReq) => {
    try {
      await createTransportBatch(data);
      toast.success('批次创建成功');
      setCreateDialogOpen(false);
      loadBatches();
    } catch (error) {
      toast.error('批次创建失败');
    }
  };

  const handleCardClick = (batch: TransportBatchListItem) => {
    navigate(`/batches/${batch.id}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 md:p-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="h-6 w-6 text-primary" />
            批次管理
          </h1>
          <CanRole roles={['admin', 'operator']}>
            <Button onClick={() => setCreateDialogOpen(true)} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              新建批次
            </Button>
          </CanRole>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索批次编号或名称..."
              value={params.keyword || ''}
              onChange={(e) => setParams({ ...params, keyword: e.target.value, page: 1 })}
              className="pl-10 h-11"
            />
          </div>
          <Select
            value={params.status || 'all'}
            onValueChange={(value) =>
              setParams({
                ...params,
                status: value === 'all' ? undefined : (value as TransportBatchListParams['status']),
                page: 1,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-40 h-11">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="pending">待发运</SelectItem>
              <SelectItem value="in_transit">运输中</SelectItem>
              <SelectItem value="completed">已完成</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-xl bg-card animate-pulse" />
            ))}
          </div>
        ) : batches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-muted-foreground">暂无批次数据</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {batches.map((batch) => (
              <BatchListCard
                key={batch.id}
                batch={batch}
                onClick={() => handleCardClick(batch)}
              />
            ))}
          </div>
        )}
      </div>

      <CreateBatchDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateSubmit}
      />
    </div>
  );
}
