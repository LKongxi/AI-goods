import { Card } from '@client/src/components/ui/card';
import { Button } from '@client/src/components/ui/button';
import { Package, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import type { PendingCargoItem } from '@shared/api.interface';

interface CargoCheckCardProps {
  cargo: PendingCargoItem;
  onStartCheck: () => void;
}

const statusIcons: Record<string, typeof Package> = {
  pending: HelpCircle,
  normal: CheckCircle,
  damaged: AlertTriangle,
  lost: AlertTriangle,
};

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: '待盘点', color: 'text-muted-foreground' },
  normal: { label: '正常', color: 'text-status-success' },
  damaged: { label: '货损', color: 'text-status-damage' },
  lost: { label: '丢失', color: 'text-status-damage' },
};

export function CargoCheckCard({ cargo, onStartCheck }: CargoCheckCardProps) {
  return (
    <Card className="p-4 rounded-xl border-l-4 border-l-primary">
      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
          <Package className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">
            {cargo.cargoName}
          </h3>
          <p className="text-sm text-muted-foreground">
            {cargo.specification || '无规格'} · {cargo.quantity} 件
          </p>
        </div>
      </div>
      
      {/* 货物照片展示 */}
      {cargo.photoUrls && cargo.photoUrls.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-muted-foreground mb-2">货物照片：</p>
          <div className="flex flex-wrap gap-2">
            {cargo.photoUrls.map((url, index) => (
              <img
                key={index}
                src={url}
                alt={`${cargo.cargoName} 照片 ${index + 1}`}
                className="w-20 h-20 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => window.open(url, '_blank')}
              />
            ))}
          </div>
        </div>
      )}
      
      <Button
        onClick={onStartCheck}
        className="w-full mt-4 h-12 text-base"
        size="lg"
      >
        开始盘点
      </Button>
    </Card>
  );
}
