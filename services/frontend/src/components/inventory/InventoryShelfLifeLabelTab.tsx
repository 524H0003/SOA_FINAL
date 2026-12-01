import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Ingredient } from "@/src/types/restaurant";
import { formatDateVn } from "./inventoryHelpers";

/** Props for the thermal label preview tab. */
export interface LabelTemplateTabProps {
  /** Ingredients available at the active branch. */
  readonly branchIngredients: readonly Ingredient[];
}

/** Previews ingredient label data without inventing timestamps or expiry dates. */
export function LabelTemplateTab({
  branchIngredients,
}: LabelTemplateTabProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Xem trước tem nguyên liệu</CardTitle>
      </CardHeader>
      <CardContent>
        {branchIngredients.length === 0 ? (
          <p>Chưa có nguyên liệu tại chi nhánh để xem trước tem.</p>
        ) : (
          branchIngredients.map((ingredient) => (
            <section key={ingredient.id}>
              <h3>{ingredient.name}</h3>
              <dl>
                <dt>Thời điểm mở</dt>
                <dd>Chưa ghi nhận</dd>
                <dt>Hạn sử dụng gốc</dt>
                <dd>
                  {ingredient.primaryExpiryDate
                    ? formatDateVn(ingredient.primaryExpiryDate)
                    : "Chưa thiết lập"}
                </dd>
              </dl>
            </section>
          ))
        )}
      </CardContent>
    </Card>
  );
}
