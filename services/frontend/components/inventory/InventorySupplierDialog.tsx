import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui";
import {
  CenteredFormDialog,
  FormFieldError,
  FormTwoColGrid,
  Stack,
} from "@/components/layout/LayoutPrimitives";

/** Props for supplier creation dialog. */
export interface InventorySupplierDialogProps {
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Supplier modal open state. */
  readonly supModalOpen: boolean;
  /** Supplier modal open setter. */
  readonly setSupModalOpen: (open: boolean) => void;
  /** Supplier name. */
  readonly supName: string;
  /** Supplier name setter. */
  readonly setSupName: (v: string) => void;
  /** Supplier contract code. */
  readonly supContract: string;
  /** Supplier contract setter. */
  readonly setSupContract: (v: string) => void;
  /** Supplier phone. */
  readonly supPhone: string;
  /** Supplier phone setter. */
  readonly setSupPhone: (v: string) => void;
  /** Supplier category. */
  readonly supCategory: string;
  /** Supplier category setter. */
  readonly setSupCategory: (v: string) => void;
  /** Supplier form errors. */
  readonly supErrors: ReadonlyMap<string, string>;
  /** Supplier errors setter. */
  readonly setSupErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** Supplier submit handler. */
  readonly onCreateSupplier: () => void;
}

/** Renders Supplier creation modal. */
export function InventorySupplierDialog(
  p: InventorySupplierDialogProps,
): React.JSX.Element {
  const {
    clearFieldError,
    supModalOpen,
    setSupModalOpen,
    supName,
    setSupName,
    supContract,
    setSupContract,
    supPhone,
    setSupPhone,
    supCategory,
    setSupCategory,
    supErrors,
    setSupErrors,
    onCreateSupplier,
  } = p;

  return (
    <CenteredFormDialog
      open={supModalOpen}
      onOpenChange={setSupModalOpen}
      title="Thêm nhà cung cấp đã ký kết"
      description="Lưu thông tin pháp nhân & hợp đồng nhà cung cấp để đặt hàng định kỳ."
      footer={
        <>
          <Button variant="outline" onClick={() => setSupModalOpen(false)}>
            Hủy
          </Button>
          <Button onClick={onCreateSupplier}>Lưu nhà cung cấp</Button>
        </>
      }
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Label htmlFor="sup-name">Tên nhà cung cấp</Label>
          <Input
            id="sup-name"
            placeholder="Nhập tên nhà cung cấp..."
            aria-invalid={supErrors.has("name")}
            value={supName}
            onChange={(e) => {
              setSupName(e.target.value);
              clearFieldError(setSupErrors, "name");
            }}
          />
          <FormFieldError message={supErrors.get("name")} />
        </Stack>
        <FormTwoColGrid>
          <Stack gap="xs">
            <Label htmlFor="sup-contract">Mã hợp đồng ký kết</Label>
            <Input
              id="sup-contract"
              placeholder="Nhập mã hợp đồng..."
              aria-invalid={supErrors.has("contract")}
              value={supContract}
              onChange={(e) => {
                setSupContract(e.target.value);
                clearFieldError(setSupErrors, "contract");
              }}
            />
            <FormFieldError message={supErrors.get("contract")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="sup-phone">Số điện thoại liên hệ</Label>
            <Input
              id="sup-phone"
              placeholder="Nhập số điện thoại..."
              aria-invalid={supErrors.has("phone")}
              value={supPhone}
              onChange={(e) => {
                setSupPhone(e.target.value);
                clearFieldError(setSupErrors, "phone");
              }}
            />
            <FormFieldError message={supErrors.get("phone")} />
          </Stack>
        </FormTwoColGrid>
        <Stack gap="xs">
          <Label htmlFor="sup-cat">Nhóm hàng cung ứng</Label>
          <Input
            id="sup-cat"
            placeholder="Nhập nhóm hàng cung ứng..."
            aria-invalid={supErrors.has("category")}
            value={supCategory}
            onChange={(e) => {
              setSupCategory(e.target.value);
              clearFieldError(setSupErrors, "category");
            }}
          />
          <FormFieldError message={supErrors.get("category")} />
        </Stack>
      </Stack>
    </CenteredFormDialog>
  );
}
