import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Thin client for the HitPay Payment Request API.
 * Docs: https://docs.hitpayapp.com/apis/guide/online-payments
 */

export type HitpayCredentials = {
  apiKey: string;
  salt: string;
  env: "sandbox" | "production";
};

export type HitpayPaymentRequest = {
  id: string;
  url: string;
  status: "pending" | "completed" | "failed" | "expired" | string;
  reference_number: string | null;
  amount: string;
  currency: string;
};

const BASE_URL = {
  sandbox: "https://api.sandbox.hit-pay.com/v1",
  production: "https://api.hit-pay.com/v1",
} as const;

async function request<T>(creds: HitpayCredentials, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL[creds.env]}${path}`, {
    ...init,
    headers: {
      "X-BUSINESS-API-KEY": creds.apiKey,
      "X-Requested-With": "XMLHttpRequest",
      Accept: "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`HitPay ${init.method ?? "GET"} ${path} failed (${res.status}): ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export function createPaymentRequest(
  creds: HitpayCredentials,
  params: {
    amount: string;
    currency: string;
    referenceNumber: string;
    purpose: string;
    email: string;
    name: string;
    redirectUrl: string;
    webhookUrl: string;
    expiresAt: Date;
  },
) {
  const body = new URLSearchParams({
    amount: params.amount,
    currency: params.currency,
    reference_number: params.referenceNumber,
    purpose: params.purpose,
    email: params.email,
    name: params.name,
    redirect_url: params.redirectUrl,
    webhook: params.webhookUrl,
    allow_repeated_payments: "false",
    send_email: "true",
  });
  return request<HitpayPaymentRequest>(creds, "/payment-requests", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
}

export function getPaymentRequest(creds: HitpayCredentials, id: string) {
  return request<HitpayPaymentRequest>(creds, `/payment-requests/${encodeURIComponent(id)}`);
}

function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}

/** Legacy form-encoded webhook: HMAC-SHA256 over sorted `key+value` pairs (excluding `hmac`). */
export function verifyLegacyWebhook(fields: Record<string, string>, salt: string): boolean {
  const { hmac, ...rest } = fields;
  if (!hmac) return false;
  const message = Object.keys(rest)
    .sort()
    .map((k) => `${k}${rest[k]}`)
    .join("");
  return safeEqualHex(createHmac("sha256", salt).update(message).digest("hex"), hmac);
}

/** JSON event webhook: `Hitpay-Signature` is HMAC-SHA256 of the raw body. */
export function verifyEventWebhook(rawBody: string, signature: string, salt: string): boolean {
  return safeEqualHex(createHmac("sha256", salt).update(rawBody).digest("hex"), signature);
}
