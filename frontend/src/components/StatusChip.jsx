const CHIPS = {
  active: { label: "Active", className: "chip chip-active" },
  paid: { label: "Paid", className: "chip chip-paid" },
  expired: { label: "Expired", className: "chip" },
  cancelled: { label: "Cancelled", className: "chip" },
  pending: { label: "Pending", className: "chip chip-pending" },
  success: { label: "Paid", className: "chip chip-paid" },
  failed: { label: "Failed", className: "chip chip-danger" },
};

// Works for both link statuses and payment statuses
export default function StatusChip({ status }) {
  const chip = CHIPS[status] ?? { label: status, className: "chip" };
  return <span className={chip.className}>{chip.label}</span>;
}
