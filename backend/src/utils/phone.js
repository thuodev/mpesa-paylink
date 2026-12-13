// Accepts 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX, +2547XXXXXXXX (spaces and dashes allowed)
const KENYAN_PHONE = /^(?:\+?254|0)([17]\d{8})$/;

// Returns the Daraja format (2547XXXXXXXX), or null if the number isn't a valid Kenyan mobile
export const normalizePhone = (input) => {
  if (typeof input !== "string") return null;
  const match = input.replace(/[\s-]/g, "").match(KENYAN_PHONE);
  return match ? `254${match[1]}` : null;
};

// 254712345678 -> 2547*****678, for receipts and logs
export const maskPhone = (phone) =>
  phone.length < 8 ? phone : `${phone.slice(0, 4)}*****${phone.slice(-3)}`;
