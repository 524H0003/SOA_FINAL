import {
  type DailyColumnTotal,
  type DailyDishCell,
  buildMonthlyCogsMatrix,
} from "./reportMatrixHelpers";

type CogsMatrix = ReturnType<typeof buildMonthlyCogsMatrix>;

/** Formats compact VND for daily matrix cells (e.g. 1.250k). */
function formatCompactMoney(amount: number | null): string {
  if (amount === null) return "—";
  if (amount <= 0) return "0";
  return `${Math.round(amount / 1000).toLocaleString("vi-VN")}k`;
}

/** Renders the two-pane sticky COGS matrix table. */
export function ReportsCogsMatrixTable({
  matrix,
}: {
  readonly matrix: CogsMatrix;
}): React.JSX.Element {
  return (                <div className="flex w-full items-start">
                  <div className="shrink-0 border-r-2 border-stone-300 bg-background">
                    <table className="border-collapse text-sm text-foreground">
                      <thead className="sticky top-0 z-20 bg-stone-100">
                        <tr className="h-[76px]">
                          <th
                            className={
                              "w-[210px] min-w-[210px] px-3.5 text-left " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Món ăn
                          </th>
                          <th
                            className={
                              "w-[64px] min-w-[64px] px-2 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            ĐVT
                          </th>
                          <th
                            className={
                              "w-[100px] min-w-[100px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Giá bán
                          </th>
                          <th
                            className={
                              "w-[104px] min-w-[104px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Tổng xuất
                          </th>
                          <th
                            className={
                              "w-[116px] min-w-[116px] px-3 text-center " +
                              "font-bold border-b border-r border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            Tổng Cost
                          </th>
                          <th
                            className={
                              "w-[86px] min-w-[86px] px-3 text-center " +
                              "font-bold border-b border-border " +
                              "whitespace-nowrap"
                            }
                          >
                            % Cost
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {matrix.rows.map((row) => (
                          <tr
                            key={row.id}
                            className="h-12 hover:bg-stone-50 transition-colors"
                          >
                            <td
                              className={
                                "w-[210px] max-w-[210px] px-3.5 font-semibold " +
                                "border-b border-r border-border truncate"
                              }
                              title={row.name}
                            >
                              {row.name}
                            </td>
                            <td
                              className={
                                "px-2 text-center text-muted-foreground " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.unitLabel}
                            </td>
                            <td
                              className={
                                "px-3 text-center tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.price.toLocaleString("vi-VN")}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-bold tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.totalQty.toLocaleString("vi-VN")}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-medium tabular-nums " +
                                "border-b border-r border-border"
                              }
                            >
                              {row.totalCost?.toLocaleString("vi-VN") ?? "—"}
                            </td>
                            <td
                              className={
                                "px-3 text-center font-semibold tabular-nums " +
                                "border-b border-border"
                              }
                            >
                              {row.totalCostPct === null
                                ? "—"
                                : `${row.totalCostPct.toFixed(1)}%`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 z-20 bg-stone-100 font-bold">
                        <tr className="h-12">
                          <td
                            colSpan={3}
                            className={
                              "px-3.5 text-left border-t-2 border-r " +
                              "border-stone-300"
                            }
                          >
                            Tổng cộng ({matrix.rows.length} món)
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-r border-stone-300"
                            }
                          >
                            {matrix.grandQty.toLocaleString("vi-VN")}
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-r border-stone-300"
                            }
                          >
                            {matrix.grandCost?.toLocaleString("vi-VN") ?? "—"}
                          </td>
                          <td
                            className={
                              "px-3 text-center tabular-nums border-t-2 " +
                              "border-stone-300"
                            }
                          >
                            {matrix.grandCostPct === null
                              ? "—"
                              : `${matrix.grandCostPct.toFixed(1)}%`}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="flex-1 min-w-0 overflow-x-auto">
                    <table
                      className={
                        "w-max min-w-full border-collapse text-sm text-foreground"
                      }
                    >
                      <thead className="sticky top-0 z-20 bg-stone-100">
                        <tr className="h-[38px]">
                          {matrix.dailyTotals.map((dt) => (
                            <th
                              key={dt.ymd}
                              colSpan={3}
                              className={
                                "px-3 text-center font-bold border-b " +
                                "border-r border-border min-w-[216px]"
                              }
                            >
                              Ngày {dt.shortDate}
                            </th>
                          ))}
                        </tr>
                        <tr className="h-[38px]">
                          {matrix.dailyTotals.map((dt) => (
                            <SubHeaderCells key={dt.ymd} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {matrix.rows.map((row) => (
                          <tr
                            key={row.id}
                            className="h-12 hover:bg-stone-50 transition-colors"
                          >
                            {row.days.map((cell) => (
                              <DayDataCells key={cell.ymd} cell={cell} />
                            ))}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 z-20 bg-stone-100 font-bold">
                        <tr className="h-12">
                          {matrix.dailyTotals.map((dt) => (
                            <DayTotalCells key={dt.ymd} total={dt} />
                          ))}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
  );
}

/** Sub-header 3-column cell for each calendar day. */
function SubHeaderCells(): React.JSX.Element {
  return (
    <>
      <th
        className={
          "w-[64px] min-w-[64px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        Xuất
      </th>
      <th
        className={
          "w-[84px] min-w-[84px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        Cost
      </th>
      <th
        className={
          "w-[72px] min-w-[72px] px-2.5 text-center font-semibold " +
          "text-stone-700 border-b border-r border-border whitespace-nowrap"
        }
      >
        %Cost
      </th>
    </>
  );
}

/** Props for DayDataCells. */
interface DayDataCellsProps {
  /** Daily dish cell metrics. */
  readonly cell: DailyDishCell;
}

/** Renders 3 centered monochrome daily cells (qty, cost, %cost) for one dish. */
function DayDataCells({ cell }: DayDataCellsProps): React.JSX.Element {
  const emptyCls =
    "px-2.5 text-center text-stone-300 border-b border-r border-border";
  const cellCls =
    "px-2.5 text-center tabular-nums border-b border-r border-border";
  if (cell.qty <= 0) {
    return (
      <>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
      </>
    );
  }
  return (
    <>
      <td className={cellCls}>{cell.qty}</td>
      <td className={cellCls}>{formatCompactMoney(cell.cost)}</td>
      <td className={`${cellCls} font-medium`}>
        {cell.costPct === null ? "—" : `${cell.costPct.toFixed(1)}%`}
      </td>
    </>
  );
}

/** Props for DayTotalCells. */
interface DayTotalCellsProps {
  /** Aggregated daily column totals. */
  readonly total: DailyColumnTotal;
}

/** Renders 3 centered monochrome daily total footer cells for one calendar day. */
function DayTotalCells({ total }: DayTotalCellsProps): React.JSX.Element {
  const emptyCls =
    "px-2.5 text-center text-stone-400 border-t-2 border-r border-stone-300";
  const cellCls =
    "px-2.5 text-center tabular-nums border-t-2 border-r border-stone-300";
  if (total.qty <= 0) {
    return (
      <>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
        <td className={emptyCls}>—</td>
      </>
    );
  }
  return (
    <>
      <td className={cellCls}>{total.qty}</td>
      <td className={cellCls}>{formatCompactMoney(total.cost)}</td>
      <td className={cellCls}>
        {total.costPct === null ? "—" : `${total.costPct.toFixed(1)}%`}
      </td>
    </>
  );
}
