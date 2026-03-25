import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@client/src/components/ui/radio-group';
import { Progress } from '@client/src/components/ui/progress';
import { Camera, Loader2, ImageOff, MapPin, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';
import { getDataloom } from '@lark-apaas/client-toolkit/dataloom';
import { getDefaultBucketId } from '@lark-apaas/client-toolkit/tools/storage';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { capabilityClient } from '@lark-apaas/client-toolkit';
import { toast } from 'sonner';
import type { CheckStatus } from '@shared/api.interface';
import type { PendingCargoItem } from '@shared/api.interface';

interface CheckSubmitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cargo: PendingCargoItem | null;
  onSubmit: (cargoId: string, checkStatus: CheckStatus, checkRemark?: string, photoUrl?: string, similarityScore?: number, location?: { lat: number; lng: number }) => Promise<void>;
}

const checkOptions = [
  { value: 'normal', label: '正常', description: '货物状态良好', color: 'text-status-success' },
  { value: 'damaged', label: '货损', description: '货物有损坏', color: 'text-status-damage' },
  { value: 'lost', label: '丢失', description: '货物未找到', color: 'text-status-damage' },
] as const;

export function CheckSubmitDialog({
  open,
  onOpenChange,
  cargo,
  onSubmit,
}: CheckSubmitDialogProps) {
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('normal');
  const [checkRemark, setCheckRemark] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [similarityScore, setSimilarityScore] = useState<number | null>(null);
  const [compareResult, setCompareResult] = useState<string>('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 获取当前用户信息
  const userInfo = useCurrentUserProfile();

  const requiresRemark = checkStatus === 'damaged' || checkStatus === 'lost';
  const hasOriginalPhoto = cargo?.photoUrls && cargo.photoUrls.length > 0;

  // 重置状态当对话框关闭时
  useEffect(() => {
    if (!open) {
      setCheckStatus('normal');
      setCheckRemark('');
      setPhotoUrl('');
      setSimilarityScore(null);
      setCompareResult('');
      setLocation(null);
    }
  }, [open]);

  // 获取当前地理位置
  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setIsGettingLocation(false);
      },
      (error) => {
        logger.error('获取位置失败', error);
        toast.error('无法获取当前位置，请检查定位权限');
        setIsGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // 对话框打开时自动获取位置
  useEffect(() => {
    if (open && !location && !isGettingLocation) {
      getCurrentLocation();
    }
  }, [open]);

  // 从比对结果文本中提取相似度百分比
  const extractSimilarityScore = (content: string): number | null => {
    // 匹配 "相似度：85%" 或 "相似度为 85%" 或 "85%" 等格式
    const patterns = [
      /相似度[：:]\s*(\d+)%/i,
      /相似度为\s*(\d+)%/i,
      /(\d+)%\s*相似/i,
      /(\d+)%/,
    ];
    
    for (const pattern of patterns) {
      const match = content.match(pattern);
      if (match) {
        const score = parseInt(match[1], 10);
        if (score >= 0 && score <= 100) {
          return score;
        }
      }
    }
    return null;
  };

  // 执行图片比对
  const compareImages = async (originalUrl: string, checkUrl: string) => {
    setIsComparing(true);
    setCompareResult('');
    setSimilarityScore(null);
    
    try {
      const stream = capabilityClient
        .load('cargo_photo_comparison_for_inventory_check')
        .callStream('imageCompare', {
          mainImage: [originalUrl],
          compareImage: [checkUrl],
        });

      let fullContent = '';
      for await (const chunk of stream) {
        const chunkData = chunk as { content?: string };
        if (chunkData.content) {
          fullContent += chunkData.content;
          setCompareResult(fullContent);
        }
      }

      // 提取相似度分数
      const score = extractSimilarityScore(fullContent);
      if (score !== null) {
        setSimilarityScore(score);
      }
    } catch (error) {
      logger.error('图片比对失败', error);
      toast.error('图片比对失败，请手动确认货物状态');
    } finally {
      setIsComparing(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const dataloom = await getDataloom();
      const { data, error: uploadError } = await dataloom
        .storage
        .from(getDefaultBucketId())
        .uploadFile(file);
      if (uploadError || !data) {
        throw new Error(uploadError?.message || '上传失败');
      }
      setPhotoUrl(data.download_url);
      
      // 上传成功后，如果有原照片则进行比对
      if (hasOriginalPhoto && cargo?.photoUrls?.[0]) {
        await compareImages(cargo.photoUrls[0], data.download_url);
      }
    } catch (error) {
      logger.error('文件上传失败', error);
      toast.error('文件上传失败');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!cargo) return;
    if (requiresRemark && !checkRemark.trim()) return;
    if (!photoUrl) {
      toast.error('请上传盘点照片');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        cargo.id, 
        checkStatus, 
        checkRemark || undefined, 
        photoUrl,
        similarityScore ?? undefined,
        location || undefined
      );
      onOpenChange(false);
      // 状态重置在 useEffect 中处理
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!cargo) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>盘点货物</DialogTitle>
          <DialogDescription>
            {cargo.cargoName} · {cargo.specification || '无规格'} · {cargo.quantity} 件
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 操作人信息 */}
          <div className="flex items-center gap-3 p-3 bg-accent/50 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">操作人</p>
                <p className="text-sm font-medium">{userInfo?.name || '加载中...'}</p>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <MapPin className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">盘点位置</p>
                <p className="text-sm font-medium">
                  {isGettingLocation ? '获取中...' : location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : '未获取'}
                </p>
              </div>
              {!location && !isGettingLocation && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={getCurrentLocation}
                  className="h-7 text-xs"
                >
                  重试
                </Button>
              )}
            </div>
          </div>
          {/* 货物原照片展示 */}
          {hasOriginalPhoto && (
            <div className="space-y-2">
              <Label>货物原照片（参考）</Label>
              <div className="relative">
                <img
                  src={cargo.photoUrls![0]}
                  alt="货物原照片"
                  className="w-full h-32 object-cover rounded-lg border border-border"
                />
                {cargo.photoUrls!.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                    共 {cargo.photoUrls!.length} 张
                  </div>
                )}
              </div>
            </div>
          )}

          {!hasOriginalPhoto && (
            <div className="space-y-2">
              <Label>货物原照片（参考）</Label>
              <div className="w-full h-32 bg-muted rounded-lg flex flex-col items-center justify-center border border-dashed border-border">
                <ImageOff className="h-8 w-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">无原照片</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>盘点状态</Label>
            <RadioGroup
              value={checkStatus}
              onValueChange={(value) => setCheckStatus(value as CheckStatus)}
              className="grid gap-2"
            >
              {checkOptions.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.value} id={option.value} />
                  <Label htmlFor={option.value} className="flex-1 cursor-pointer">
                    <span className={option.color}>{option.label}</span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {option.description}
                    </span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {requiresRemark && (
            <div className="space-y-2">
              <Label>
                备注说明 <span className="text-status-damage">*</span>
              </Label>
              <Input
                value={checkRemark}
                onChange={(e) => setCheckRemark(e.target.value)}
                placeholder={`请说明${checkStatus === 'damaged' ? '货损' : '丢失'}情况`}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>
              盘点照片 <span className="text-status-damage">*</span>
              <span className="text-xs text-muted-foreground font-normal ml-1">(必填)</span>
            </Label>
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              <Camera className="h-4 w-4 mr-2" />
              {isUploading ? '上传中...' : photoUrl ? '重新上传' : '拍照/上传'}
            </Button>
            
            {photoUrl && (
              <div className="mt-2">
                <img
                  src={photoUrl}
                  alt="盘点照片"
                  className="w-full h-32 object-cover rounded-lg border border-border"
                />
              </div>
            )}

            {/* 比对结果展示 */}
            {isComparing && (
              <div className="mt-3 p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>正在进行图片比对分析...</span>
                </div>
              </div>
            )}

            {similarityScore !== null && !isComparing && (
              <div className="mt-3 p-3 bg-muted rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">照片相似度</span>
                  <span className={`text-sm font-bold ${
                    similarityScore >= 80 ? 'text-status-success' :
                    similarityScore >= 50 ? 'text-status-pending' :
                    'text-status-damage'
                  }`}>
                    {similarityScore}%
                  </span>
                </div>
                <Progress 
                  value={similarityScore} 
                  className="h-2"
                />
                <p className="text-xs text-muted-foreground">
                  {similarityScore >= 80 ? '照片高度相似，核验通过' :
                   similarityScore >= 50 ? '照片相似度一般，请人工确认' :
                   '照片差异较大，请仔细核对'}
                </p>
              </div>
            )}

            {hasOriginalPhoto && photoUrl && !isComparing && similarityScore === null && !compareResult && (
              <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">比对分析未完成，请稍后或手动确认货物状态</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1 h-12"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            className="flex-1 h-12"
            onClick={handleSubmit}
            disabled={isSubmitting || isComparing || !photoUrl || (requiresRemark && !checkRemark.trim())}
          >
            {isSubmitting ? '提交中...' : isComparing ? '比对中...' : '提交'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
