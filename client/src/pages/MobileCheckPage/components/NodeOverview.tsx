import { Progress } from '@client/src/components/ui/progress';
import { Package, ClipboardList, Clock } from 'lucide-react';
import type { NodeOverviewResp } from '@shared/api.interface';

interface NodeOverviewProps {
  overview: NodeOverviewResp | null;
}

export function NodeOverview({ overview }: NodeOverviewProps) {
  if (!overview) return null;

  return (
    <div className="bg-primary text-primary-foreground rounded-2xl p-5 mb-4 shadow-md">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold">{overview.nodeName}</h2>
          <p className="text-sm text-primary-foreground/80">{overview.batchName}</p>
        </div>
        <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center">
          <ClipboardList className="h-6 w-6" />
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm">盘点进度</span>
          <span className="text-lg font-bold">{overview.progress}%</span>
        </div>
        <Progress value={overview.progress} className="h-2 bg-white/20" />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-white/10 rounded-lg p-2">
          <p className="text-xs text-primary-foreground/70">总数</p>
          <p className="text-lg font-bold">{overview.totalCargoCount}</p>
        </div>
        <div className="bg-white/10 rounded-lg p-2">
          <p className="text-xs text-primary-foreground/70">待盘点</p>
          <p className="text-lg font-bold text-status-pending">{overview.pendingCount}</p>
        </div>
        <div className="bg-white/10 rounded-lg p-2">
          <p className="text-xs text-primary-foreground/70">已完成</p>
          <p className="text-lg font-bold text-status-success">{overview.completedCount}</p>
        </div>
      </div>
    </div>
  );
}
