import { Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FormFieldError,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";

/** Editable draft row inside the BOM editor. */
interface DraftBomRow {
  /** Ingredient ID from ingredientPool. */
  readonly ingredientId: string;
  /** Raw string input for numeric quantity validation. */
  readonly quantityText: string;
}

/** Props for the BOM editor card. */
export interface KitchenBomEditorProps {
  /** Draft BOM rows state. */
  readonly draftBom: readonly DraftBomRow[];
  /** Setter for draft BOM rows. */
  readonly setDraftBom: React.Dispatch<
    React.SetStateAction<readonly DraftBomRow[]>
  >;
  /** Available ingredient pool for selection. */
  readonly ingredientPool: readonly Ingredient[];
  /** Current form error message. */
  readonly formError: string;
  /** Setter for form error message. */
  readonly setFormError: React.Dispatch<React.SetStateAction<string>>;
}

/**
 * BOM editor card component for managing ingredient quantities. Handles
 * adding/removing ingredients and editing their quantities.
 */
export function KitchenBomEditor({
  draftBom,
  setDraftBom,
  ingredientPool,
  formError,
  setFormError,
}: KitchenBomEditorProps): React.JSX.Element {
  /** Appends an unused ingredient row to the BOM draft list. */
  function handleAddBomRow(): void {
    const usedIds = new Set(draftBom.map((r) => r.ingredientId));
    const candidate =
      ingredientPool.find((i) => !usedIds.has(i.id)) ?? ingredientPool[0];
    if (!candidate) {
      return;
    }
    setDraftBom([
      ...draftBom,
      { ingredientId: candidate.id, quantityText: "0.1" },
    ]);
    setFormError("");
  }

  return (
    <Card>
      <CardHeader>
        <Stack gap="sm" className="flex items-center justify-between">
          <CardTitle>1. Định lượng chuẩn (1 phần)</CardTitle>
          <Button
            size="sm"
            variant="outline"
            disabled={ingredientPool.length === 0}
            onClick={handleAddBomRow}
          >
            <Plus />
            Thêm NVL
          </Button>
        </Stack>
      </CardHeader>
      <CardContent>
        <Stack gap="sm">
          {draftBom.length === 0 ? (
            <SurfaceBox>
              <MutedText>Chưa có nguyên liệu nào trong BOM.</MutedText>
            </SurfaceBox>
          ) : (
            draftBom.map((row, idx) => {
              const ing = ingredientPool.find((i) => i.id === row.ingredientId);
              return (
                <SurfaceBox key={`${row.ingredientId}-${idx}`}>
                  <div className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                      <Select
                        value={row.ingredientId}
                        onValueChange={(val) => {
                          if (!val) {
                            return;
                          }
                          setDraftBom((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, ingredientId: val } : item,
                            ),
                          );
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue>
                            {ing?.name ?? row.ingredientId}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {ingredientPool.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={row.quantityText}
                      onChange={(e) => {
                        setFormError("");
                        const val = e.target.value;
                        setDraftBom((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, quantityText: val } : item,
                          ),
                        );
                      }}
                      className="w-28 text-right tabular-nums"
                      aria-label={`Định lượng ${ing?.name ?? "nguyên liệu"}`}
                    />
                    <Badge variant="outline" className="shrink-0">
                      {ing?.unit ?? "kg"}
                    </Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Xóa nguyên liệu"
                      onClick={() =>
                        setDraftBom((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 className="text-muted-foreground size-4" />
                    </Button>
                  </div>
                </SurfaceBox>
              );
            })
          )}
          {formError.length > 0 ? <FormFieldError message={formError} /> : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
