/** Human labels for order statuses, including the partial ones. */
const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  partially_shipped: "Partly shipped",
  partially_delivered: "Partly delivered",
  partially_cancelled: "Partly cancelled",
};

export function orderStatusLabel(status: string | null | undefined): string {
  if (!status) return "";
  return (
    ORDER_STATUS_LABELS[status] ??
    status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
  );
}
