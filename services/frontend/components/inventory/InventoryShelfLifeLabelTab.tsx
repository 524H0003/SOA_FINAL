import { Pencil, Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CenteredCell,
  InlineRow,
  LargeTableBox,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

import { formatDateVn } from "./inventoryHelpers";

const DEFAULT_LABEL_CONFIG: LabelTemplateConfig = {
  headerTitle: "LẨU À LA CARTE",
  showTypeBadge: true,
  showStartedAt: true,
  showCreatedBy: true,
  storageNote: "Bảo quản lạnh 0–4°C · Dùng theo FIFO",
};

/**
 * Props for the Shelf-Life Rules tab: ingredient HSD governance and prep
 * templates.
 */
interface ShelfLifeRulesTabProps {
  /** Whether current user is Admin/HTTT. */
  readonly isAdmin: boolean;
  /** Active branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized prep batch templates. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Admin updates standard post-open hours and optional primary expiry date. */
  readonly onUpdatePostOpenHours: (
    ingId: string,
    hours: number,
    primaryExpiryDate?: string,
  ) => void;
  /** Admin creates or updates a standardized prep batch template. */
  readonly onUpsertPrepTemplate: (payload: {
    /** Existing template ID when editing. */
    readonly id?: string;
    /** Standardized prep batch name. */
    readonly name: string;
    /** Source ingredient identifier. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard post-prep shelf-life hours. */
    readonly prepShelfLifeHours: number;
  }) => void;
  /** Admin opens rule editor for an ingredient. */
  readonly onOpenRuleModal: (ing: Ingredient) => void;
  /** Admin opens prep template editor. */
  readonly onOpenPrepModal: (existing?: PrepTemplate) => void;
}

/**
 * Renders the Shelf-Life Rules tab: HSD governance table and prep template
 * table.
 */
function ShelfLifeRulesTab({
  isAdmin,
  branchIngredients,
  prepTemplates,
  onUpdatePostOpenHours,
  onUpsertPrepTemplate,
  onOpenRuleModal,
  onOpenPrepModal,
}: ShelfLifeRulesTabProps): React.JSX.Element {
  void onUpdatePostOpenHours;
  void onUpsertPrepTemplate;
  return (
    <Card>
      <CardHeader>
        <InlineRow justify="between">
          <Stack gap="xs">
            <CardTitle>
              HSD gốc (NCC) & Quy chuẩn sau khui / Bán thành phẩm
            </CardTitle>
            <CardDescription>
              HSD gốc nhập từ bao bì NCC khi nhận hàng PO. Chuẩn giờ sau khui và
              BTP do bộ phận HTTT (Admin) ban hành.
            </CardDescription>
          </Stack>
          {isAdmin ? (
            <Button variant="outline" onClick={() => onOpenPrepModal()}>
              <Plus />
              Thêm chuẩn BTP
            </Button>
          ) : (
            <Badge variant="secondary">
              <ShieldAlert />
              Thông số chuẩn do HTTT khóa
            </Badge>
          )}
        </InlineRow>
      </CardHeader>
      <CardContent>
        <Stack gap="lg">
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nguyên vật liệu</TableHead>
                  <TableHead>HSD gốc NCC</TableHead>
                  <TableHead>
                    <CenteredCell>Chuẩn sau khui</CenteredCell>
                  </TableHead>
                  {isAdmin ? (
                    <TableHead>
                      <CenteredCell>Cấu hình HTTT</CenteredCell>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {branchIngredients.map((ing) => (
                  <TableRow key={ing.id}>
                    <TableCell>
                      <strong>{ing.name}</strong>
                    </TableCell>
                    <TableCell>
                      {ing.primaryExpiryDate
                        ? formatDateVn(ing.primaryExpiryDate)
                        : "Chưa cập nhật"}
                    </TableCell>
                    <TableCell>
                      <CenteredCell>
                        <Badge variant="outline">
                          {ing.openedShelfLifeHours ?? 48} giờ
                        </Badge>
                      </CenteredCell>
                    </TableCell>
                    {isAdmin ? (
                      <TableCell>
                        <CenteredCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onOpenRuleModal(ing)}
                          >
                            Chỉnh chuẩn
                          </Button>
                        </CenteredCell>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LargeTableBox>

          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bán thành phẩm chuẩn (BTP)</TableHead>
                  <TableHead>NVL gốc cấu thành</TableHead>
                  <TableHead>
                    <CenteredCell>Đơn vị</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>HSD chuẩn sau sơ chế</CenteredCell>
                  </TableHead>
                  {isAdmin ? (
                    <TableHead>
                      <CenteredCell>Cấu hình HTTT</CenteredCell>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {prepTemplates.map((tpl: PrepTemplate) => (
                  <TableRow key={tpl.id}>
                    <TableCell>
                      <strong>{tpl.name}</strong>
                    </TableCell>
                    <TableCell>{tpl.sourceIngredientName}</TableCell>
                    <TableCell>
                      <CenteredCell>{tpl.unit}</CenteredCell>
                    </TableCell>
                    <TableCell>
                      <CenteredCell>
                        <Badge variant="secondary">
                          {tpl.prepShelfLifeHours} giờ
                        </Badge>
                      </CenteredCell>
                    </TableCell>
                    {isAdmin ? (
                      <TableCell>
                        <CenteredCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onOpenPrepModal(tpl)}
                          >
                            <Pencil />
                            Sửa chuẩn
                          </Button>
                        </CenteredCell>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LargeTableBox>
        </Stack>
      </CardContent>
    </Card>
  );
}

/** Props for the Label Template tab: thermal label layout designer. */
interface LabelTemplateTabProps {
  /** Current label template configuration. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Admin saves updated label template config. */
  readonly onSaveLabelTemplateConfig?: (config: LabelTemplateConfig) => void;
  /** Branch ingredients available for the label preview. */
  readonly branchIngredients: readonly Ingredient[];
}

/**
 * Renders the Label Template tab: thermal label layout configuration with live
 * preview.
 */
function LabelTemplateTab({
  labelTemplateConfig,
  onSaveLabelTemplateConfig,
  branchIngredients,
}: LabelTemplateTabProps): React.JSX.Element {
  const activeConfig = labelTemplateConfig ?? DEFAULT_LABEL_CONFIG;
  const [tplHeader, setTplHeader] = useState<string>(activeConfig.headerTitle);
  const [tplShowType, setTplShowType] = useState<boolean>(
    activeConfig.showTypeBadge,
  );
  const [tplShowStarted, setTplShowStarted] = useState<boolean>(
    activeConfig.showStartedAt,
  );
  const [tplShowCreator, setTplShowCreator] = useState<boolean>(
    activeConfig.showCreatedBy,
  );
  const [tplStorageNote, setTplStorageNote] = useState<string>(
    activeConfig.storageNote,
  );

  const previewIngredient = branchIngredients[0];

  /** Saves Admin thermal label layout & content settings. */
  function handleSaveLabelTemplate(): void {
    onSaveLabelTemplateConfig?.({
      headerTitle: tplHeader,
      showTypeBadge: tplShowType,
      showStartedAt: tplShowStarted,
      showCreatedBy: tplShowCreator,
      storageNote: tplStorageNote,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mẫu tem Date hiển thị (Cấu hình HTTT)</CardTitle>
        <CardDescription>
          Quản trị HTTT thiết kế bố cục và thông tin in trên tem nhiệt để Bếp in
          và dán đồng bộ tại chi nhánh.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className={"grid grid-cols-1 items-stretch gap-6 lg:grid-cols-5"}>
          <div
            className={
              "border-border/70 rounded-2xl border lg:col-span-2 " +
              "bg-muted/40 flex items-center justify-center p-6"
            }
          >
            <div
              className={
                "w-full max-w-xs rounded-xl border-2 border-dashed " +
                "border-foreground/30 bg-card flex flex-col p-5 " +
                "justify-between gap-3 shadow-xs"
              }
            >
              <div className="flex flex-col gap-1">
                <span
                  className={
                    "text-[10px] font-bold tracking-wider " +
                    "text-muted-foreground uppercase"
                  }
                >
                  {tplHeader.trim() || "LẨU À LA CARTE"}
                </span>
                {tplShowType ? (
                  <Badge variant="outline" className="w-fit">
                    NVL KHUI
                  </Badge>
                ) : null}
              </div>

              {previewIngredient ? (
                <>
                  <strong className="text-foreground text-base font-extrabold">
                    {previewIngredient.name}
                  </strong>

                  <div
                    className={
                      "border-border/80 flex flex-col gap-1 border-t pt-2.5"
                    }
                  >
                    {tplShowStarted ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Mở / Làm:</span>
                        <span className="font-medium tabular-nums">
                          Chưa ghi nhận
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground font-bold">HSD:</span>
                      <strong
                        className={
                          "text-destructive font-extrabold tabular-nums"
                        }
                      >
                        {previewIngredient.primaryExpiryDate
                          ? formatDateVn(previewIngredient.primaryExpiryDate)
                          : "Chưa thiết lập"}
                      </strong>
                    </div>
                    {tplShowCreator ? (
                      <span className="text-muted-foreground pt-0.5 text-[11px]">
                        Người in: —
                      </span>
                    ) : null}
                    {tplStorageNote.trim().length > 0 ? (
                      <span className="text-muted-foreground text-[11px]">
                        {tplStorageNote}
                      </span>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Chưa có nguyên liệu tại chi nhánh để xem trước tem.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <Stack gap="md">
              <Stack gap="xs">
                <Label htmlFor="it-tpl-header">Tiêu đề đầu tem</Label>
                <Input
                  id="it-tpl-header"
                  value={tplHeader}
                  onChange={(e) => setTplHeader(e.target.value)}
                  placeholder="VD: LẨU À LA CARTE"
                />
              </Stack>
              <SurfaceBox>
                <InlineRow justify="between">
                  <Label htmlFor="it-tpl-type">
                    Hiển thị nhãn loại (NVL / BTP)
                  </Label>
                  <Switch
                    id="it-tpl-type"
                    checked={tplShowType}
                    onCheckedChange={setTplShowType}
                  />
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <Label htmlFor="it-tpl-started">
                    Hiển thị thời điểm Mở / Làm
                  </Label>
                  <Switch
                    id="it-tpl-started"
                    checked={tplShowStarted}
                    onCheckedChange={setTplShowStarted}
                  />
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <Label htmlFor="it-tpl-creator">
                    Hiển thị tên người in tem
                  </Label>
                  <Switch
                    id="it-tpl-creator"
                    checked={tplShowCreator}
                    onCheckedChange={setTplShowCreator}
                  />
                </InlineRow>
              </SurfaceBox>
              <Stack gap="xs">
                <Label htmlFor="it-tpl-note">
                  Dòng ghi chú bảo quản cuối tem
                </Label>
                <Input
                  id="it-tpl-note"
                  value={tplStorageNote}
                  onChange={(e) => setTplStorageNote(e.target.value)}
                  placeholder="VD: Bảo quản lạnh 0–4°C · Dùng theo FIFO"
                />
              </Stack>
              <div className="flex justify-end pt-1">
                <Button onClick={handleSaveLabelTemplate}>Lưu mẫu tem</Button>
              </div>
            </Stack>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export { ShelfLifeRulesTab, LabelTemplateTab };
