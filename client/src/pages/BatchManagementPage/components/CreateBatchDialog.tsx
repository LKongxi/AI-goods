import { Button } from '@client/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Plus, Trash2, Upload, X, ImageIcon, FileSpreadsheet, Download } from 'lucide-react';
import { useState, useRef } from 'react';
import type { CreateTransportBatchReq } from '@shared/api.interface';
import { getDataloom } from '@lark-apaas/client-toolkit/dataloom';
import { getDefaultBucketId } from '@lark-apaas/client-toolkit/tools/storage';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

interface NodeInput {
  id: string;
  nodeName: string;
  nodeOrder: number;
}

interface CargoInput {
  id: string;
  cargoName: string;
  specification: string;
  quantity: number;
  photoUrls: string[];
}

interface CreateBatchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateTransportBatchReq) => Promise<void>;
}

export function CreateBatchDialog({
  open,
  onOpenChange,
  onSubmit,
}: CreateBatchDialogProps) {
  const [batchNo, setBatchNo] = useState('');
  const [name, setName] = useState('');
  const [remark, setRemark] = useState('');
  const [nodes, setNodes] = useState<NodeInput[]>([
    { id: '1', nodeName: '集港', nodeOrder: 1 },
    { id: '2', nodeName: '装船', nodeOrder: 2 },
    { id: '3', nodeName: '海运', nodeOrder: 3 },
  ]);
  const [cargoItems, setCargoItems] = useState<CargoInput[]>([
    { id: '1', cargoName: '', specification: '', quantity: 1, photoUrls: [] },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingCargoId, setUploadingCargoId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddNode = () => {
    setNodes((prev) => [
      ...prev,
      { id: Date.now().toString(), nodeName: '', nodeOrder: prev.length + 1 },
    ]);
  };

  const handleRemoveNode = (id: string) => {
    setNodes((prev) =>
      prev
        .filter((n) => n.id !== id)
        .map((n, i) => ({ ...n, nodeOrder: i + 1 }))
    );
  };

  const handleUpdateNode = (id: string, nodeName: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, nodeName } : n))
    );
  };

  const handleAddCargo = () => {
    setCargoItems((prev) => [
      ...prev,
      { id: Date.now().toString(), cargoName: '', specification: '', quantity: 1, photoUrls: [] },
    ]);
  };

  const handleRemoveCargo = (id: string) => {
    setCargoItems((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateCargo = (
    id: string,
    field: keyof CargoInput,
    value: string | number | string[]
  ) => {
    setCargoItems((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleFileSelect = async (cargoId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploadingCargoId(cargoId);
    try {
      const dataloom = await getDataloom();
      const bucketId = getDefaultBucketId();
      const uploadedUrls: string[] = [];

      for (const file of Array.from(files)) {
        const { data, error } = await dataloom
          .storage
          .from(bucketId)
          .uploadFile(file);

        if (error || !data) {
          logger.error('文件上传失败:', error?.message || '未知错误');
          toast.error(`上传失败: ${file.name}`);
          continue;
        }

        uploadedUrls.push(data.download_url);
      }

      if (uploadedUrls.length > 0) {
        const cargo = cargoItems.find((c) => c.id === cargoId);
        if (cargo) {
          handleUpdateCargo(cargoId, 'photoUrls', [...cargo.photoUrls, ...uploadedUrls]);
        }
        toast.success(`成功上传 ${uploadedUrls.length} 张图片`);
      }
    } catch (error) {
      logger.error('上传图片出错:', error);
      toast.error('上传图片失败');
    } finally {
      setUploadingCargoId(null);
    }
  };

  const handleRemovePhoto = (cargoId: string, photoIndex: number) => {
    const cargo = cargoItems.find((c) => c.id === cargoId);
    if (cargo) {
      const newPhotoUrls = cargo.photoUrls.filter((_, i) => i !== photoIndex);
      handleUpdateCargo(cargoId, 'photoUrls', newPhotoUrls);
    }
  };

  // 下载Excel模板
  const downloadTemplate = () => {
    const templateData = [
      { '货物名称': '示例货物1', '规格型号': '规格A', '数量': 10 },
      { '货物名称': '示例货物2', '规格型号': '规格B', '数量': 20 },
    ];
    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '货物模板');
    XLSX.writeFile(workbook, '货物导入模板.xlsx');
    toast.success('模板下载成功');
  };

  // 解析Excel文件
  const parseExcelFile = (file: File): Promise<Array<{ cargoName: string; specification?: string; quantity: number }>> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

          if (jsonData.length === 0) {
            reject(new Error('Excel文件为空'));
            return;
          }

          // 获取第一行的键名（支持多种可能的列名）
          const firstRow = jsonData[0];
          const keys = Object.keys(firstRow);

          // 映射列名（支持中英文列名变体）
          const nameKey = keys.find(k => {
            const kl = k.toLowerCase().trim();
            return kl.includes('货物名称') ||
                   kl.includes('name') ||
                   kl.includes('品名') ||
                   kl === '货物' ||
                   kl === 'cargo' ||
                   kl === '名称';
          });
          const specKey = keys.find(k => {
            const kl = k.toLowerCase().trim();
            return kl.includes('规格型号') ||
                   kl.includes('spec') ||
                   kl.includes('型号') ||
                   kl.includes('规格');
          });
          const qtyKey = keys.find(k => {
            const kl = k.toLowerCase().trim();
            return kl.includes('数量') ||
                   kl.includes('quantity') ||
                   kl.includes('qty') ||
                   kl.includes('件数') ||
                   kl.includes('count') ||
                   kl === '数';
          });

          if (!nameKey) {
            const availableKeys = keys.join(', ');
            reject(new Error(
              `未找到"货物名称"列。检测到以下列名：${availableKeys}\n\n` +
              `请确保Excel包含以下任一列名：\n` +
              `- 货物名称 / 品名 / name / cargo\n\n` +
              `可选列名：\n` +
              `- 规格型号 / spec / 规格\n` +
              `- 数量 / quantity / qty / 件数`
            ));
            return;
          }

          const mappedData = jsonData.map((row, index) => {
            const cargoName = String(row[nameKey] || '').trim();
            const specification = specKey ? String(row[specKey] || '').trim() : '';
            const quantityRaw = qtyKey ? row[qtyKey] : 1;
            const quantity = parseInt(String(quantityRaw), 10) || 1;

            if (!cargoName) {
              throw new Error(`第 ${index + 2} 行货物名称为空`);
            }

            return {
              cargoName,
              specification: specification || undefined,
              quantity,
            };
          });

          resolve(mappedData);
        } catch (error) {
          reject(error instanceof Error ? error : new Error('解析Excel失败'));
        }
      };
      reader.onerror = () => reject(new Error('读取文件失败'));
      reader.readAsArrayBuffer(file);
    });
  };

  // 处理Excel文件选择
  const handleExcelSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    // 验证文件类型
    const validTypes = ['.xlsx', '.xls', '.csv'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!validTypes.includes(fileExt)) {
      toast.error('请选择Excel文件（.xlsx, .xls, .csv）');
      return;
    }

    setIsImporting(true);
    try {
      const importedData = await parseExcelFile(file);

      if (importedData.length === 0) {
        toast.warning('未导入任何数据');
        return;
      }

      // 将导入的数据转换为CargoInput格式并添加到列表
      const newCargoItems: CargoInput[] = importedData.map((item) => ({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        cargoName: item.cargoName,
        specification: item.specification || '',
        quantity: item.quantity,
        photoUrls: [],
      }));

      setCargoItems((prev) => [...prev, ...newCargoItems]);
      toast.success(`成功导入 ${importedData.length} 条货物数据`);

      // 清空input，允许重复导入相同文件
      if (excelInputRef.current) {
        excelInputRef.current.value = '';
      }
    } catch (error) {
      logger.error('导入Excel失败:', error);
      toast.error(error instanceof Error ? error.message : '导入失败，请检查文件格式');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSubmit = async () => {
    if (!batchNo.trim() || !name.trim()) return;
    if (nodes.some((n) => !n.nodeName.trim())) return;
    if (cargoItems.some((c) => !c.cargoName.trim())) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        batchNo: batchNo.trim(),
        name: name.trim(),
        remark: remark.trim() || undefined,
        nodes: nodes.map(({ nodeName, nodeOrder }) => ({ nodeName, nodeOrder })),
        cargoItems: cargoItems.map(
          ({ cargoName, specification, quantity, photoUrls }) => ({
            cargoName,
            specification: specification || undefined,
            quantity,
            photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
          })
        ),
      });
      onOpenChange(false);
      setBatchNo('');
      setName('');
      setRemark('');
      setNodes([
        { id: '1', nodeName: '集港', nodeOrder: 1 },
        { id: '2', nodeName: '装船', nodeOrder: 2 },
        { id: '3', nodeName: '海运', nodeOrder: 3 },
      ]);
      setCargoItems([
        { id: '1', cargoName: '', specification: '', quantity: 1, photoUrls: [] },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>创建运输批次</DialogTitle>
          <DialogDescription>
            填写批次信息和货物详情，创建后可在看板中管理
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="batchNo">批次编号 *</Label>
              <Input
                id="batchNo"
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                placeholder="如 BATCH-2024-001"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">批次名称 *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如 上海-洛杉矶货运批次"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>运输节点</Label>
            <div className="space-y-2">
              {nodes.map((node) => (
                <div key={node.id} className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground w-6">
                    {node.nodeOrder}.
                  </span>
                  <Input
                    value={node.nodeName}
                    onChange={(e) => handleUpdateNode(node.id, e.target.value)}
                    placeholder="节点名称"
                    className="flex-1"
                  />
                  {nodes.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveNode(node.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddNode}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              添加节点
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>货物信息</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={downloadTemplate}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Download className="h-4 w-4 mr-1" />
                  下载模板
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => excelInputRef.current?.click()}
                  disabled={isImporting}
                >
                  {isImporting ? (
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-1" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4 mr-1" />
                  )}
                  导入Excel
                </Button>
                <input
                  ref={excelInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => handleExcelSelect(e.target.files)}
                />
              </div>
            </div>
            {cargoItems.length > 0 && (
              <p className="text-xs text-muted-foreground">
                已添加 {cargoItems.length} 条货物，支持继续手动添加或导入Excel
              </p>
            )}
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {cargoItems.map((cargo) => (
                <div key={cargo.id} className="p-3 border rounded-lg space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1 space-y-2">
                      <Input
                        value={cargo.cargoName}
                        onChange={(e) =>
                          handleUpdateCargo(cargo.id, 'cargoName', e.target.value)
                        }
                        placeholder="货物名称 *"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={cargo.specification}
                          onChange={(e) =>
                            handleUpdateCargo(cargo.id, 'specification', e.target.value)
                          }
                          placeholder="规格型号"
                        />
                        <Input
                          type="number"
                          min={1}
                          value={cargo.quantity}
                          onChange={(e) =>
                            handleUpdateCargo(
                              cargo.id,
                              'quantity',
                              parseInt(e.target.value) || 1
                            )
                          }
                          placeholder="数量"
                        />
                      </div>
                    </div>
                    {cargoItems.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveCargo(cargo.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {/* 图片上传区域 */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">货物照片（各角度、包装、唛头等）</Label>
                    <div className="flex flex-wrap gap-2">
                      {cargo.photoUrls.map((url, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={url}
                            alt={`货物照片 ${index + 1}`}
                            className="w-20 h-20 object-cover rounded-lg border"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(cargo.id, index)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[cargo.id]?.click()}
                        disabled={uploadingCargoId === cargo.id}
                        className="w-20 h-20 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-1 hover:border-primary hover:bg-accent transition-colors disabled:opacity-50"
                      >
                        {uploadingCargoId === cargo.id ? (
                          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">添加照片</span>
                          </>
                        )}
                      </button>
                      <input
                        ref={(el) => { fileInputRefs.current[cargo.id] = el; }}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFileSelect(cargo.id, e.target.files)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddCargo}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              添加货物
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="remark">备注</Label>
            <Input
              id="remark"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="可选备注信息"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? '创建中...' : '创建批次'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
