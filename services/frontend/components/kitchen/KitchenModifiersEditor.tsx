import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  MutedText,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";

/** Editable draft row inside the Modifiers & Portion Factor editor. */
interface DraftModifierRow {
  /** Modifier identifier. */
  readonly id: string;
  /** Customer-facing modifier name e.g. Tiêu chuẩn, Phần lớn. */
  readonly name: string;
  /** BOM quantity multiplier text e.g. 1, 1.4. */
  readonly factorText: string;
  /** Extra surcharge in VND text e.g. 0, 45000. */
  readonly priceText: string;
}

/** Props for the Modifiers editor card. */
export interface KitchenModifiersEditorProps {
  /** Draft modifiers state. */
  readonly draftModifiers: readonly DraftModifierRow[];
  /** Setter for draft modifiers. */
  readonly setDraftModifiers: React.Dispatch<
    React.SetStateAction<readonly DraftModifierRow[]>
  >;
  /** Setter for form error message. */
  readonly setFormError: React.Dispatch<React.SetStateAction<string>>;
}

/**
 * Modifiers & Portion Factor editor card component. Handles adding/removing
 * modifier options and editing their properties.
 */
export function KitchenModifiersEditor({
  draftModifiers,
  setDraftModifiers,
  setFormError,
}: KitchenModifiersEditorProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <Stack gap="sm" className="flex items-center justify-between">
          <CardTitle>Hệ số phần (Modifiers)</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setDraftModifiers((prev) => [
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
        </Stack>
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
                      setFormError("");
                      const val = e.target.value;
                      setDraftModifiers((prev) =>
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
                        setFormError("");
                        const val = e.target.value;
                        setDraftModifiers((prev) =>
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
                        setFormError("");
                        const val = e.target.value;
                        setDraftModifiers((prev) =>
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
                      setDraftModifiers((prev) =>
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
