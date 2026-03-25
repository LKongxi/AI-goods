import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Package, ClipboardList } from 'lucide-react';
import { NodeOverview } from './components/NodeOverview';
import { CargoCheckCard } from './components/CargoCheckCard';
import { CheckSubmitDialog } from './components/CheckSubmitDialog';
import {
  getNodeOverview,
  getPendingCargoList,
  submitCargoCheck,
} from '@client/src/api';
import type {
  NodeOverviewResp,
  PendingCargoItem,
  CheckStatus,
  PendingCargoListParams,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

export default function MobileCheckPage() {
  const [searchParams] = useSearchParams();
  const nodeId = searchParams.get('nodeId');

  const [overview, setOverview] = useState<NodeOverviewResp | null>(null);
  const [cargoList, setCargoList] = useState<PendingCargoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCargo, setSelectedCargo] = useState<PendingCargoItem | null>(null);
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);
  const [params, setParams] = useState<PendingCargoListParams>({
    page: 1,
    pageSize: 20,
  });

  const loadData = useCallback(async () => {
    if (!nodeId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [overviewRes, cargoRes] = await Promise.all([
        getNodeOverview(nodeId),
        getPendingCargoList(nodeId, params),
      ]);
      setOverview(overviewRes);
      setCargoList(cargoRes.items);
    } catch (error) {
      toast.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  }, [nodeId, params]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStartCheck = (cargo: PendingCargoItem) => {
    setSelectedCargo(cargo);
    setCheckDialogOpen(true);
  };

  const handleSubmitCheck = async (
    cargoId: string,
    checkStatus: 'normal' | 'damaged' | 'lost',
    checkRemark?: string,
    photoUrl?: string,
    similarityScore?: number,
    location?: { lat: number; lng: number }
  ) => {
    try {
      const result = await submitCargoCheck(cargoId, {
        checkStatus,
        checkRemark,
        photoUrl,
        similarityScore,
        location,
      });

      if (result.nodeAutoAdvanced) {
        toast.success(
          result.nextNodeName
            ? `节点已流转至「${result.nextNodeName}」`
            : '所有节点已完成，批次已结束'
        );
      } else {
        toast.success('盘点提交成功');
      }

      loadData();
      return Promise.resolve();
    } catch (error) {
      toast.error('盘点提交失败');
      return Promise.reject(error);
    }
  };

  if (!nodeId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <ClipboardList className="h-8 w-8 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            盘点作业
          </h2>
          <p className="text-muted-foreground mb-6">
            请从批次管理页面选择批次进入盘点，或直接在 URL 中添加节点 ID 参数
          </p>
          <UniversalLink
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Package className="h-4 w-4 mr-2" />
            返回批次管理
          </UniversalLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto p-4 pb-20">
        <NodeOverview overview={overview} />

        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-foreground">待盘点货物</h3>
          <span className="text-sm text-muted-foreground">
            {cargoList.length} 件
          </span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-card animate-pulse" />
            ))}
          </div>
        ) : cargoList.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-2">暂无待盘点货物</p>
            {overview && overview.progress === 100 && (
              <p className="text-sm text-status-success">当前节点盘点已完成</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {cargoList.map((cargo) => (
              <CargoCheckCard
                key={cargo.id}
                cargo={cargo}
                onStartCheck={() => handleStartCheck(cargo)}
              />
            ))}
          </div>
        )}
      </div>

      <CheckSubmitDialog
        open={checkDialogOpen}
        onOpenChange={setCheckDialogOpen}
        cargo={selectedCargo}
        onSubmit={handleSubmitCheck}
      />
    </div>
  );
}
