import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";

/** Traceability viewer component. */
export function TraceabilityViewer(): React.JSX.Element {
  const [orderId, setOrderId] = useState<string>("");
  const [traceData, setTraceData] = useState<{
    orderId: string;
    traceChain: readonly {
      orderId: string;
      traceType: string;
      ingredientId: string;
      ingredientName: string | null;
      warehouseId: string;
      warehouseName: string | null;
      quantity: number;
      ledgerId: string;
      ledgerCreatedAt: string | null;
      receiptChain: readonly {
        receiptId: string | null;
        receiptDocumentNo: string | null;
        receiptReceivedAt: string | null;
        lotNo: string;
        expiryDate: string | null;
        receivedQty: number;
        unit: string;
        supplierCode: string | null;
        supplierName: string | null;
      }[];
    }[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async () => {
    if (!orderId.trim()) {
      toast.error("Vui lòng nhập mã đơn hàng");
      return;
    }

    setIsLoading(true);
    const res = await restaurantService.getOrderTraceability(orderId.trim());

    if (!res.ok) {
      toast.error(res.message);
      setTraceData(null);
      setIsLoading(false);
      return;
    }

    if (res.data) {
      setTraceData(res.data);
    }
    setIsLoading(false);
    toast.success("Đã tải truy xuất thành công");
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleString("vi-VN");
  };

  const getTraceTypeLabel = (type: string) => {
    switch (type) {
      case "HOLD_CONSUME":
        return "Giữ/Consume";
      case "STOCK_ISSUE":
        return "Xuất kho";
      default:
        return type;
    }
  };

  const getTraceTypeBadge = (type: string) => {
    switch (type) {
      case "HOLD_CONSUME":
        return <Badge variant="secondary">{getTraceTypeLabel(type)}</Badge>;
      case "STOCK_ISSUE":
        return <Badge variant="destructive">{getTraceTypeLabel(type)}</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Truy xuất nguyên liệu theo đơn hàng</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Nhập mã đơn hàng (Order ID)"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="max-w-md flex-1"
          />
          <Button onClick={handleSearch} disabled={isLoading}>
            {isLoading ? "Đang tải..." : "Truy xuất"}
          </Button>
        </div>

        {traceData && (
          <div className="space-y-4">
            <div className="text-muted-foreground text-sm">
              Đơn hàng:{" "}
              <span className="font-mono font-medium">{traceData.orderId}</span>
              {" | "}
              {traceData.traceChain.length} mục truy xuất
            </div>

            {traceData.traceChain.length === 0 ? (
              <div className="text-muted-foreground py-8 text-center">
                Không tìm thấy dữ liệu truy xuất cho đơn hàng này.
              </div>
            ) : (
              <div className="space-y-3">
                {traceData.traceChain.map((item, index) => (
                  <Collapsible
                    key={`${item.ledgerId}-${index}`}
                    open={index < 3}
                  >
                    <CollapsibleTrigger
                      className={
                        /* tw */ `
                          bg-muted/50 hover:bg-muted/70 w-full rounded-lg p-3
                          text-left transition-colors
                        `
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm">
                            {item.ingredientName ?? item.ingredientId}
                          </span>
                          {getTraceTypeBadge(item.traceType)}
                          <Badge variant="outline">
                            {item.quantity} {item.receiptChain[0]?.unit ?? ""}
                          </Badge>
                        </div>
                        <div className="text-muted-foreground text-sm">
                          {formatDate(item.ledgerCreatedAt)}
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-3 pt-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Kho: </span>
                          <span className="font-medium">
                            {item.warehouseName ?? item.warehouseId}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            Ledger ID:{" "}
                          </span>
                          <span className="font-mono">{item.ledgerId}</span>
                        </div>
                      </div>

                      {item.receiptChain.length > 0 && (
                        <div className="border-t pt-3">
                          <h5 className="mb-2 font-medium">
                            Chuỗi nhập kho (Receipt Chain):
                          </h5>
                          <div className="space-y-2">
                            {item.receiptChain.map((receipt, rIndex) => (
                              <div
                                key={`${receipt.receiptId}-${rIndex}`}
                                className="bg-muted/30 rounded-lg p-3 text-sm"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-medium">
                                    {receipt.receiptDocumentNo ??
                                      receipt.receiptId ??
                                      "N/A"}
                                  </span>
                                  <Badge variant="outline">
                                    {receipt.receivedQty} {receipt.unit}
                                  </Badge>
                                </div>
                                <div
                                  className={
                                    /* tw */ `
                                      text-muted-foreground mt-1 grid
                                      grid-cols-2 gap-2 text-xs
                                    `
                                  }
                                >
                                  <div>
                                    Lô:{" "}
                                    <span className="font-mono">
                                      {receipt.lotNo}
                                    </span>
                                  </div>
                                  <div>
                                    Hết hạn:{" "}
                                    {receipt.expiryDate
                                      ? formatDate(receipt.expiryDate)
                                      : "N/A"}
                                  </div>
                                  <div>
                                    Nhà cung cấp:{" "}
                                    {receipt.supplierName ??
                                      receipt.supplierCode ??
                                      "N/A"}
                                  </div>
                                  <div>
                                    Ngày nhận:{" "}
                                    {receipt.receiptReceivedAt
                                      ? formatDate(receipt.receiptReceivedAt)
                                      : "N/A"}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
