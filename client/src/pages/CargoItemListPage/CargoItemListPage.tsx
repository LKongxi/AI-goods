import { useEffect, useState, useCallback } from 'react';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Search, Package, Boxes, Eye, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { getCargoItemList, getTransportBatchList } from '@client/src/api';
import type {
  CargoItemListItem,
  CargoItemListParams,
  TransportBatchListItem,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { Image } from '@client/src/components/ui/image';

const checkStatusConfig: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  pending: {
    label: '待盘点',
    color: 'text-status-pending',
    bgColor: 'bg-status-pending-bg',
  },
  normal: {
    label: '正常',
    color: 'text-status-success',
    bgColor: 'bg-status-success-bg',
  },
  damaged: {
    label: '货损',
    color: 'text-status-damage',
    bgColor: 'bg-status-damage-bg',
  },
  lost: {
    label: '丢失',
    color: 'text-status-damage',
    bgColor: 'bg-status-damage-bg',
  },
};

export default function CargoItemListPage() {
  const [cargoItems, setCargoItems] = useState<CargoItemListItem[]>([]);
  const [batches, setBatches] = useState<TransportBatchListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');
  const [params, setParams] = useState<CargoItemListParams>({
    page: 1,
    pageSize: 20,
  });

  const loadCargoItems = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams: CargoItemListParams = {
        ...params,
        batchId: selectedBatchId === 'all' ? undefined : selectedBatchId,
      };
      const res = await getCargoItemList(queryParams);
      setCargoItems(res.items);
      setTotal(res.total);
    } catch (error) {
      toast.error('加载货物列表失败');
    } finally {
      setLoading(false);
    }
  }, [params, selectedBatchId]);

  const loadBatches = useCallback(async () => {
    try {
      const res = await getTransportBatchList({ page: 1, pageSize: 100 });
      setBatches(res.items);
    } catch (error) {
      // 静默处理
    }
  }, []);

  useEffect(() => {
    loadCargoItems();
  }, [loadCargoItems]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const handlePageChange = (newPage: number) => {
    setParams((prev) => ({ ...prev, page: newPage }));
  };

  const handleBatchSelect = (batchId: string) => {
    setSelectedBatchId(batchId);
    setParams((prev) => ({ ...prev, page: 1 }));
  };

  const totalPages = Math.ceil(total / (params.pageSize || 20));

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen flex-col md:flex-row">
        {/* 左侧批次列表 - 桌面端显示 */}
        <div className="hidden md:flex w-72 border-r border-border bg-card flex-col flex-shrink-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Package className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-foreground">选择批次</h2>
                <p className="text-xs text-muted-foreground">点击切换数据</p>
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
                查看所有批次的货物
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
                <Boxes className="h-6 w-6 text-primary" />
                货物明细
              </h1>
              <p className="text-sm text-muted-foreground">
                {selectedBatchId === 'all'
                  ? '查看所有批次的货物信息'
                  : `${selectedBatch?.batchNo} · ${selectedBatch?.name}`}
              </p>
            </div>
          </div>

          {/* 移动端批次选择器 */}
          <div className="md:hidden p-4 pb-0 border-b border-border">
            <Select
              value={selectedBatchId}
              onValueChange={handleBatchSelect}
            >
              <SelectTrigger className="w-full h-11">
                <SelectValue placeholder="选择批次" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部批次</SelectItem>
                {batches.map((batch) => (
                  <SelectItem key={batch.id} value={batch.id}>
                    <div className="flex flex-col items-start">
                      <span>{batch.name}</span>
                      <span className="text-xs text-muted-foreground">{batch.batchNo}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 筛选器 */}
          <div className="p-4 md:p-6 pb-0 flex-shrink-0">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索货物名称..."
                  value={params.keyword || ''}
                  onChange={(e) =>
                    setParams({ ...params, keyword: e.target.value, page: 1 })
                  }
                  className="pl-10 h-11"
                />
              </div>
              <Select
                value={params.checkStatus || 'all'}
                onValueChange={(value) =>
                  setParams({
                    ...params,
                    checkStatus:
                      value === 'all'
                        ? undefined
                        : (value as CargoItemListParams['checkStatus']),
                    page: 1,
                  })
                }
              >
                <SelectTrigger className="w-full sm:w-40 h-11">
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

          {/* 货物列表 */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 pt-4">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-48 rounded-xl bg-card animate-pulse"
                  />
                ))}
              </div>
            ) : cargoItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Boxes className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">暂无货物数据</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {cargoItems.map((item) => {
                    const statusConfig = checkStatusConfig[item.checkStatus];
                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl bg-card border border-border hover:shadow-md transition-shadow"
                      >
                        {/* 货物照片 */}
                        <div className="relative h-32 rounded-lg bg-muted mb-4 overflow-hidden">
                          {item.photoUrls && item.photoUrls.length > 0 ? (
                            <Image
                              src={item.photoUrls[0]}
                              alt={item.cargoName}
                              className="w-full h-full object-cover"
                              width={400}
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Package className="h-10 w-10 text-muted-foreground/50" />
                            </div>
                          )}
                          <span
                            className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bgColor} ${statusConfig.color}`}
                          >
                            {statusConfig.label}
                          </span>
                        </div>

                        {/* 货物信息 */}
                        <div className="space-y-2">
                          <h3 className="font-medium text-foreground truncate">
                            {item.cargoName}
                          </h3>
                          {item.specification && (
                            <p className="text-sm text-muted-foreground truncate">
                              规格：{item.specification}
                            </p>
                          )}
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              数量：
                              <span className="font-medium text-foreground">
                                {item.quantity}
                              </span>{' '}
                              件
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              当前节点：
                            </span>
                            <span className="font-medium text-foreground">
                              {item.currentNodeName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm pt-2 border-t border-border">
                            <span className="text-muted-foreground text-xs">
                              {item.batchNo}
                            </span>
                            <UniversalLink
                              to={`/cargo-items/${item.id}`}
                              className="inline-flex items-center text-sm text-primary hover:text-primary/80 transition-colors"
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              查看详情
                            </UniversalLink>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 分页 */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-6">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handlePageChange((params.page || 1) - 1)
                      }
                      disabled={params.page === 1}
                    >
                      上一页
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      第 {params.page} / {totalPages} 页，共 {total} 条
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handlePageChange((params.page || 1) + 1)
                      }
                      disabled={params.page === totalPages}
                    >
                      下一页
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
