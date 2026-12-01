import { Button } from "@/components/ui/button";
import { CenteredFormDialog } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { type UserAccount } from "@/src/types/restaurant";

/** Props for DeleteUserDialog. */
export interface DeleteUserDialogProps {
  /** Target user selected for deletion, or null if closed. */
  readonly deleteTarget: UserAccount | null;
  /** Currently authenticated admin user id. */
  readonly currentUserId: string;
  /** Clears delete target to close dialog. */
  readonly onClose: () => void;
  /** Refreshes restaurant state after deletion. */
  readonly onDeleted: () => void;
}

/** Confirmation dialog for deleting a user account. */
export function DeleteUserDialog({
  deleteTarget,
  currentUserId,
  onClose,
  onDeleted,
}: DeleteUserDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={deleteTarget !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Xác nhận xóa tài khoản"
      description={
        deleteTarget
          ? `Xóa vĩnh viễn tài khoản ${deleteTarget.fullName} ` +
            `(${deleteTarget.email}) khỏi hệ thống?`
          : ""
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              if (!deleteTarget) return;
              const res = await restaurantService.deleteUserAccount(
                deleteTarget.id,
                currentUserId,
              );
              if (!res.ok) {
                toast.error(res.message);
                return;
              }
              toast.success(res.message);
              onClose();
              onDeleted();
            }}
          >
            Xóa tài khoản
          </Button>
        </>
      }
    >
      <div />
    </CenteredFormDialog>
  );
}
