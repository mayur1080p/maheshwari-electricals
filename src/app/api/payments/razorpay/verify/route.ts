import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapOrderRow, verifyRazorpaySignature } from "@/lib/razorpay";

const verifySchema = z.object({
  orderId: z.string().min(4),
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(4),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
  }

  const valid = verifyRazorpaySignature({
    razorpayOrderId: parsed.data.razorpay_order_id,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySignature: parsed.data.razorpay_signature,
  });

  if (!valid) {
    return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
  }

  const db = getDb();
  const user = await getCurrentUser();
  const row = db
    .prepare("SELECT * FROM orders WHERE id = ? AND razorpay_order_id = ?")
    .get(parsed.data.orderId, parsed.data.razorpay_order_id) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const items = JSON.parse(String(row.items_json || "[]")) as { product_id: number; quantity: number }[];
  const history = JSON.parse(String(row.status_history_json || "[]")) as {
    status: string;
    note: string;
    timestamp: string;
  }[];
  history.push({
    status: "Order Confirmed",
    note: `Online payment verified (${parsed.data.razorpay_payment_id}).`,
    timestamp: new Date().toISOString(),
  });

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE orders
       SET payment_status = 'paid',
           razorpay_payment_id = ?,
           status = 'Order Confirmed',
           status_history_json = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(parsed.data.razorpay_payment_id, JSON.stringify(history), parsed.data.orderId);

    const dec = db.prepare("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?");
    for (const item of items) {
      dec.run(item.quantity, item.product_id);
    }
    if (row.coupon_code) {
      db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE code = ?").run(String(row.coupon_code));
    }
    if (user) {
      db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
    }
  });
  tx();

  const updated = db.prepare("SELECT * FROM orders WHERE id = ?").get(parsed.data.orderId) as Record<string, unknown>;
  return NextResponse.json({ order: mapOrderRow(updated) });
}
