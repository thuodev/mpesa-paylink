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
