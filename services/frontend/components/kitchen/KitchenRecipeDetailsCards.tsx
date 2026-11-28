import { Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";

/** Editable draft row inside the Modifiers & Portion Factor editor. */
export interface DraftModifierRow {
  /** Modifier identifier. */
  readonly id: string;
  /** Customer-facing modifier name e.g. Tiêu chuẩn, Phần lớn. */
  readonly name: string;
  /** BOM quantity multiplier text e.g. 1, 1.4. */
  readonly factorText: string;
  /** Extra surcharge in VND text e.g. 0, 45000. */
  readonly priceText: string;
}

/** Props for the Modifier Factor card. */
export interface RecipeModifiersCardProps {
  /** Current draft modifiers list. */
  readonly draftModifiers: readonly DraftModifierRow[];
  /** Updates draft modifiers list. */
  readonly onChangeModifiers: (
    updater: (prev: readonly DraftModifierRow[]) => readonly DraftModifierRow[],
  ) => void;
  /** Clears top-level form error on input edit. */
  readonly onClearError: () => void;
}

/** Card editing dish modifiers (portion size factors and surcharges). */
export function RecipeModifiersCard({
  draftModifiers,
  onChangeModifiers,
  onClearError,
}: RecipeModifiersCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <InlineRow justify="between">
          <CardTitle>Hệ số phần (Modifiers)</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              onChangeModifiers((prev) => [
                ...prev,
                {
                  id: `MOD-${Date.now().toString().slice(-4)}`,
                  name: "",
                  factorText: "1",
                  priceText: "0",
                },
              ])
            }
          >
            <Plus />
            Thêm tùy chọn
          </Button>
        </InlineRow>
      </CardHeader>
      <CardContent>
        <Stack gap="sm">
          {draftModifiers.length === 0 ? (
            <SurfaceBox>
              <MutedText>
                Chưa có tùy chọn kích cỡ hoặc hương vị riêng.
              </MutedText>
            </SurfaceBox>
          ) : (
            draftModifiers.map((mod, idx) => (
              <SurfaceBox key={mod.id}>
                <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
                  <Input
                    value={mod.name}
                    placeholder="Tên tùy chọn (VD: Phần lớn, Ít cay...)"
                    onChange={(e) => {
                      onClearError();
                      const val = e.target.value;
                      onChangeModifiers((prev) =>
                        prev.map((m, i) =>
                          i === idx ? { ...m, name: val } : m,
                        ),
                      );
                    }}
                    className="min-w-44 flex-1"
                  />
                  <div className="flex shrink-0 items-center gap-1.5">
                    <MutedText>Hệ số (×):</MutedText>
                    <Input
                      type="number"
                      step="0.05"
                      min="0.1"
                      value={mod.factorText}
                      onChange={(e) => {
                        onClearError();
                        const val = e.target.value;
                        onChangeModifiers((prev) =>
                          prev.map((m, i) =>
                            i === idx ? { ...m, factorText: val } : m,
                          ),
                        );
                      }}
                      className="w-20 text-right tabular-nums"
                      aria-label={`Hệ số phần ${mod.name || idx + 1}`}
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <MutedText>Phụ thu (đ):</MutedText>
                    <Input
                      type="number"
                      step="1000"
                      value={mod.priceText}
                      onChange={(e) => {
                        onClearError();
                        const val = e.target.value;
                        onChangeModifiers((prev) =>
                          prev.map((m, i) =>
                            i === idx ? { ...m, priceText: val } : m,
                          ),
                        );
                      }}
                      className="w-28 text-right tabular-nums"
                      aria-label={`Phụ thu ${mod.name || idx + 1}`}
                    />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Xóa tùy chọn ${mod.name || idx + 1}`}
                    onClick={() =>
                      onChangeModifiers((prev) =>
                        prev.filter((_, i) => i !== idx),
                      )
                    }
                  >
                    <Trash2 className="text-muted-foreground size-4" />
                  </Button>
                </div>
              </SurfaceBox>
            ))
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** Props for SOP preparation steps editor card. */
export interface RecipeStepsCardProps {
  /** Ordered SOP step texts. */
  readonly draftSteps: readonly string[];
  /** Updates SOP step list. */
  readonly onChangeSteps: (
    updater: (prev: readonly string[]) => readonly string[],
  ) => void;
}

/** Card editing standardized dish preparation & plating SOP steps. */
export function RecipeStepsCard({
  draftSteps,
  onChangeSteps,
}: RecipeStepsCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <InlineRow justify="between">
          <CardTitle>2. Quy trình chế biến & trang trí mẫu</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onChangeSteps((prev) => [...prev, ""])}
          >
            <Plus />
            Thêm bước
          </Button>
        </InlineRow>
      </CardHeader>
      <CardContent>
        <Stack gap="sm">
          {draftSteps.length === 0 ? (
            <SurfaceBox>
              <MutedText>Chưa có bước hướng dẫn nào.</MutedText>
            </SurfaceBox>
          ) : (
            draftSteps.map((step, idx) => (
              <SurfaceBox key={`sop-step-${idx + 1}`}>
                <div className="flex items-center gap-2.5">
                  <Badge variant="secondary" className="shrink-0">
                    B{idx + 1}
                  </Badge>
                  <Input
                    value={step}
                    placeholder={`Nhập hướng dẫn bước ${idx + 1}...`}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeSteps((prev) =>
                        prev.map((s, i) => (i === idx ? val : s)),
                      );
                    }}
                    className="min-w-0 flex-1"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Xóa bước ${idx + 1}`}
                    onClick={() =>
                      onChangeSteps((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="text-muted-foreground size-4" />
                  </Button>
                </div>
              </SurfaceBox>
            ))
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
