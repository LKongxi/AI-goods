import { Badge } from '@client/src/components/ui/badge';
import { Card } from '@client/src/components/ui/card';
import type { TransportBatchListItem } from '@shared/api.interface';

interface BatchListCardProps {
  batch: TransportBatchListItem;
  onClick: () => void;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: '待发运', className: 'bg-status-pending-bg text-status-pending' },
  in_transit: { label: '运输中', className: 'bg-primary/10 text-primary' },
  completed: { label: '已完成', className: 'bg-status-success-bg text-status-success' },
};

export function BatchListCard({ batch, onClick }: BatchListCardProps) {
  const status = statusConfig[batch.status] || statusConfig.pending;

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow duration-200 rounded-xl overflow-hidden"
      onClick={onClick}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
      <div className="p-5 pl-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-muted-foreground">
                {batch.batchNo}
              </span>
              <Badge variant="secondary" className={status.className}>
                {status.label}
              </Badge>
            </div>
            <h3 className="text-base font-semibold text-foreground truncate">
              {batch.name}
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">当前节点</span>
            <p className="font-medium text-foreground mt-0.5">
              {batch.currentNodeName}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">货物总数</span>
            <p className="font-medium text-foreground mt-0.5">
              {batch.totalCargoCount} 件
            </p>
          </div>
        </div>
        {batch.abnormalCount > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center justify-center rounded-full bg-status-damage-bg px-2 py-0.5 text-xs font-medium text-status-damage">
              {batch.abnormalCount} 件异常
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
