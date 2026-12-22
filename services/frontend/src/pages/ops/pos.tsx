import { PosModals } from "@/src/components/pos/PosModals";
import { PosWorkspaceView } from "@/src/components/pos/PosWorkspaceView";
import { usePosController } from "@/src/components/pos/usePosController";

/**
 * Service & POS split-pane workspace supporting deep-linked table routing,
 * submit-to-search stacked menu filtering, dish customization, unified table
 * ticket (draft + ordered + voucher + settlement), and table session closing.
 */
function PosPage(): React.JSX.Element {
  const ctrl = usePosController();
  return (
    <>
      <PosWorkspaceView ctrl={ctrl} />
      <PosModals ctrl={ctrl} />
    </>
  );
}

export default PosPage;
