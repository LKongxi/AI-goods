import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Badge } from '@client/src/components/ui/badge';
import { ArrowLeft, Package, Boxes, FileText, MapPin, Calendar, User, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getCargoItemDetail } from '@client/src/api';
import type { CargoItemDetailResp } from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { Image } from '@client/src/components/ui/image';
import { UserDisplay } from '@client/src/components/business-ui/user-display';

const checkStatusConfig: Record<string, { label: string; color: string; bgColor: string; icon: typeof CheckCircle }> = {
  pending: { label: '待盘点', color: 'text-status-pending', bgColor: 'bg-status-pending-bg', icon: Package },
  normal: { label: '正常', color: 'text-status-success', bgColor: 'bg-status-success-bg', icon: CheckCircle },
  damaged: { label: '货损', color: 'text-status-damage', bgColor: 'bg-status-damage-bg', icon: Package },
  lost: { label: '丢失', color: 'text-status-damage', bgColor: 'bg-status-damage-bg', icon: Package },
};

export default function CargoItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [cargo, setCargo] = useState<CargoItemDetailResp | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCargoDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await getCargoItemDetail(id);
      setCargo(res);
    } catch (error) {
      toast.error('加载货物详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCargoDetail();
  }, [loadCargoDetail]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="h-12 rounded-xl bg-card animate-pulse" />
          <div className="h-64 rounded-xl bg-card animate-pulse" />
          <div className="h-96 rounded-xl bg-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!cargo) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">货物不存在或已被删除</p>
          <UniversalLink
            to="/cargo-items"
            className="inline-flex items-center mt-4 text-primary hover:text-primary/80"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            返回货物列表
          </UniversalLink>
        </div>
      </div>
    );
  }

  const statusConfig = checkStatusConfig[cargo.checkStatus];

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 md:p-6 max-w-5xl mx-auto">
        {/* 头部 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <UniversalLink
              to="/cargo-items"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent hover:bg-accent/80 transition-colors flex-shrink-0"
            >
              <ArrowLeft className="h-5 w-5 text-accent-foreground" />
            </UniversalLink>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">{cargo.cargoName}</h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{cargo.batchNo} · {cargo.batchName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <UniversalLink
              to="/check-records"
              className="inline-flex items-center justify-center rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors"
            >
              <FileText className="h-4 w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">盘点记录</span>
            </UniversalLink>
            <UniversalLink
              to="/"
              className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Boxes className="h-4 w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">批次管理</span>
            </UniversalLink>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：货物基本信息 */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  货物信息
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 货物照片 */}
                <div className="relative h-48 rounded-lg bg-muted overflow-hidden">
                  {cargo.photoUrls && cargo.photoUrls.length > 0 ? (
                    <Image
                      src={cargo.photoUrls[0]}
                      alt={cargo.cargoName}
                      className="w-full h-full object-cover"
                      width={400}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Package className="h-16 w-16 text-muted-foreground/50" />
                    </div>
                  )}
                </div>

                {/* 状态标签 */}
                <div className="flex items-center justify-center">
                  <Badge
                    variant="secondary"
                    className={`${statusConfig.bgColor} ${statusConfig.color} text-sm px-3 py-1`}
                  >
                    <statusConfig.icon className="h-4 w-4 mr-1" />
                    {statusConfig.label}
                  </Badge>
                </div>

                {/* 基本信息列表 */}
                <div className="space-y-3 pt-2">
                  {cargo.specification && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">规格型号</span>
                      <span className="font-medium text-foreground">{cargo.specification}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">数量</span>
                    <span className="font-medium text-foreground">{cargo.quantity} 件</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">当前节点</span>
                    <span className="font-medium text-foreground">{cargo.currentNodeName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">所属批次</span>
                    <span className="font-medium text-foreground">{cargo.batchNo}</span>
                  </div>
                </div>

                {/* 最近盘点信息 */}
                {(cargo.checkedBy || cargo.checkedAt) && (
                  <div className="pt-4 border-t border-border space-y-2">
                    <p className="text-sm font-medium text-foreground">最近盘点</p>
                    {cargo.checkedAt && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        {new Date(cargo.checkedAt).toLocaleString('zh-CN')}
                      </div>
                    )}
                    {cargo.checkedBy && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <UserDisplay userId={cargo.checkedBy} />
                      </div>
                    )}
                    {cargo.checkRemark && (
                      <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                        备注：{cargo.checkRemark}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 右侧：节点盘点记录 */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  节点盘点记录
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cargo.nodeRecords.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">暂无盘点记录</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      该货物尚未在任何节点完成盘点
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cargo.nodeRecords.map((record, index) => {
                      const recordStatus = checkStatusConfig[record.checkStatus];
                      return (
                        <div
                          key={record.nodeId}
                          className="relative pl-8 pb-4 last:pb-0"
                        >
                          {/* 时间轴线 */}
                          {index < cargo.nodeRecords.length - 1 && (
                            <div className="absolute left-3 top-6 bottom-0 w-0.5 bg-border" />
                          )}
                          
                          {/* 节点标记 */}
                          <div className={`absolute left-0 top-1 h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium ${recordStatus.bgColor} ${recordStatus.color}`}>
                            {record.nodeOrder}
                          </div>

                          {/* 节点内容 */}
                          <div className="p-4 rounded-xl bg-card border border-border">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                              <h4 className="font-medium text-foreground">{record.nodeName}</h4>
                              <Badge
                                variant="secondary"
                                className={`${recordStatus.bgColor} ${recordStatus.color} w-fit`}
                              >
                                {recordStatus.label}
                              </Badge>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(record.checkedAt).toLocaleString('zh-CN')}
                              </span>
                              {record.checkedBy && (
                                <span className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  <UserDisplay userId={record.checkedBy} />
                                </span>
                              )}
                            </div>
                            
                            {record.checkRemark && (
                              <p className="text-sm text-muted-foreground mt-2 bg-muted/50 p-2 rounded">
                                备注：{record.checkRemark}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
