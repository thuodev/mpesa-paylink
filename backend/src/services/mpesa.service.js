import { config } from "../config/env.js";
import { HttpError } from "../middleware/error.js";

const { baseUrl, consumerKey, consumerSecret } = config.mpesa;

let cachedToken = null; // { value, expiresAt }

// Daraja's sandbox allows about 30 requests a minute and only a burst of 3.
// Space status queries out, and back off when Safaricom pushes back.
const QUERY_MIN_GAP_MS = 4000;
let lastQueryAt = 0;
let queryBlockedUntil = 0;

export const getAccessToken = async () => {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.value;
  }

  const credentials = Buffer.from(`${consumerKey}:${consumerSecret}`).toString(
    "base64",
  );

  let res;
  try {
    res = await fetch(
      `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: { Authorization: `Basic ${credentials}` },
        signal: AbortSignal.timeout(15000),
      },
    );
  } catch (err) {
    console.error("Daraja token request failed:", err.message);
    throw new HttpError(502, "Could not reach M-Pesa, please try again");
  }

  if (!res.ok) {
    console.error("Daraja token error:", res.status, await res.text());
    throw new HttpError(502, "M-Pesa authentication failed");
  }

  const { access_token: token, expires_in: expiresIn } = await res.json();

  // Refresh a minute early so we never send a token that expires mid-request
  cachedToken = {
    value: token,
    expiresAt: Date.now() + (Number(expiresIn) - 60) * 1000,
  };
  return token;
};

// Daraja timestamp: YYYYMMDDHHmmss in Nairobi time (UTC+3)
const makeTimestamp = () =>
  new Date(Date.now() + 3 * 60 * 60 * 1000)
    .toISOString()
    .replace(/[-:T]/g, "")
    .slice(0, 14);

// phone must already be in 2547XXXXXXXX format (see utils/phone.js)
export const initiateStkPush = async ({
  phone,
  amount,
  reference,
  description,
}) => {
  const { shortcode, passkey, callbackUrl, callbackSecret } = config.mpesa;

  if (!callbackUrl || !callbackSecret) {
    throw new HttpError(500, "Payment callback is not configured");
  }

  const token = await getAccessToken();
  const timestamp = makeTimestamp();
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString(
    "base64",
  );

  const body = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phone,
    PartyB: shortcode,
    PhoneNumber: phone,
    CallBackURL: `${callbackUrl}/${callbackSecret}`,
    AccountReference: String(reference).slice(0, 12),
    TransactionDesc: String(description).slice(0, 13),
  };

  let res;
  try {
    res = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    console.error("STK push request failed:", err.message);
    throw new HttpError(502, "Could not reach M-Pesa, please try again");
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.ResponseCode !== "0") {
    console.error("STK push rejected:", res.status, data);
    throw new HttpError(
      502,
      "Could not start the M-Pesa payment, please try again",
    );
  }

  return {
    merchantRequestId: data.MerchantRequestID,
    checkoutRequestId: data.CheckoutRequestID,
  };
};

// Returns { resultCode, resultDesc } once Safaricom knows the outcome, or null if it is
// still undecided, the lookup failed, or we are backing off (the caller tries again later)
export const queryStkStatus = async (checkoutRequestId) => {
  const now = Date.now();
  if (now < queryBlockedUntil || now - lastQueryAt < QUERY_MIN_GAP_MS)
    return null;
  lastQueryAt = now;

  const { shortcode, passkey } = config.mpesa;

  let token;
  try {
    token = await getAccessToken();
  } catch {
    queryBlockedUntil = Date.now() + 15000;
    return null;
  }

  const timestamp = makeTimestamp();
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString(
    "base64",
  );

  let res;
  try {
    res = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    console.error("STK query request failed:", err.message);
    queryBlockedUntil = Date.now() + 15000;
    return null;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // 500.001.1001 is the normal "still being processed" answer: no need to back off
    if (data.errorCode !== "500.001.1001") {
      console.error("STK query error:", res.status, data);
      queryBlockedUntil = Date.now() + 60000;
    }
    return null;
  }

  if (data.ResultCode === undefined) return null;
  return { resultCode: Number(data.ResultCode), resultDesc: data.ResultDesc };
};
