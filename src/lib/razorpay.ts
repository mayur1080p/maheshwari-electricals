import crypto from "crypto";
import type { Order, Product } from "./types";

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createRazorpayOrder(params: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; keyId: string }> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured.");
  }

  const amountPaise = Math.round(params.amountInRupees * 100);
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes || {},
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed: ${errText}`);
  }

  const data = (await res.json()) as { id: string; amount: number; currency: string };
  return { ...data, keyId };
}

export function verifyRazorpaySignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return false;

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.razorpaySignature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    sku: String(row.sku),
    name: String(row.name),
    slug: String(row.slug),
    brand: String(row.brand),
    category_slug: String(row.category_slug),
    category_name: row.category_name ? String(row.category_name) : undefined,
    short_description: String(row.short_description || ""),
    description: String(row.description || ""),
    price: Number(row.price),
    original_price: Number(row.original_price),
    discount_percent: Number(row.discount_percent),
    stock: Number(row.stock),
    rating: Number(row.rating),
    review_count: Number(row.review_count),
    images: JSON.parse(String(row.images_json || "[]")),
    specs: JSON.parse(String(row.specs_json || "{}")),
    features: JSON.parse(String(row.features_json || "[]")),
    warranty: String(row.warranty || ""),
    delivery_info: String(row.delivery_info || ""),
    is_featured: Boolean(row.is_featured),
    is_best_seller: Boolean(row.is_best_seller),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_trending: Boolean(row.is_trending),
    is_special_offer: Boolean(row.is_special_offer),
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    user_id: row.user_id === null ? null : Number(row.user_id),
    customer_name: String(row.customer_name),
    customer_email: String(row.customer_email),
    customer_phone: String(row.customer_phone),
    address: JSON.parse(String(row.address_json || "{}")),
    items: JSON.parse(String(row.items_json || "[]")),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    shipping_fee: Number(row.shipping_fee),
    total: Number(row.total),
    payment_method: row.payment_method as Order["payment_method"],
    payment_status: row.payment_status as Order["payment_status"],
    razorpay_order_id: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpay_payment_id: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    status: row.status as Order["status"],
    status_history: JSON.parse(String(row.status_history_json || "[]")),
    notes: String(row.notes || ""),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}
