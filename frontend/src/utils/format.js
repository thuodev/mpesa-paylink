const kes = new Intl.NumberFormat("en-KE");

export const formatKes = (amount) => `KES ${kes.format(amount)}`;

export const formatDate = (iso) =>
  new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeZone: "Africa/Nairobi",
  }).format(new Date(iso));

export const formatDateTime = (iso) =>
  new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date(iso));

// The public pay page address for a link (the page itself comes later)
export const payUrl = (slug) => `${window.location.origin}/pay/${slug}`;

// 0712 345 678 -> 254712345678, for WhatsApp links. Returns null if it isn't a Kenyan mobile.
export const toInternationalPhone = (input) => {
  const match = String(input ?? "")
    .replace(/[\s-]/g, "")
    .match(/^(?:\+?254|0)([17]\d{8})$/);
  return match ? `254${match[1]}` : null;
};
