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

// A WhatsApp link with the payment message typed out, opened straight to the client's chat when a phone is known
export const whatsappHref = (link) => {
  const greeting = link.clientName ? `Hi ${link.clientName}, ` : "Hi, ";
  const message = `${greeting}here is your payment link for ${link.title} (${formatKes(link.amount)}): ${payUrl(link.slug)}`;
  return `https://wa.me/${toInternationalPhone(link.clientPhone) ?? ""}?text=${encodeURIComponent(message)}`;
};
