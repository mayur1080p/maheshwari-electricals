import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapOrderRow } from "@/lib/razorpay";

const updateSchema = z.object({
  id: z.string().min(4),
  status: z.enum([
    "Order Placed",
    "Order Confirmed",
    "Processing",
    "Shipped",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ]).optional(),
  payment_status: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
  note: z.string().trim().max(300).optional(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const rows = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all() as Record<string, unknown>[];
  return NextResponse.json({ orders: rows.map(mapOrderRow) });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order update payload" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(parsed.data.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const nextStatus = parsed.data.status || String(existing.status);
  const nextPayStatus = parsed.data.payment_status || String(existing.payment_status);
  const history = JSON.parse(String(existing.status_history_json || "[]")) as {
    status: string;
    note: string;
    timestamp: string;
  }[];

  if (parsed.data.status && parsed.data.status !== existing.status) {
    history.push({
      status: parsed.data.status,
      note: parsed.data.note || `Status updated to ${parsed.data.status} by admin.`,
      timestamp: new Date().toISOString(),
    });
  }

  db.prepare(
    `UPDATE orders
     SET status = ?, payment_status = ?, status_history_json = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextStatus, nextPayStatus, JSON.stringify(history), parsed.data.id);

  const updated = db.prepare("SELECT * FROM orders WHERE id = ?").get(parsed.data.id) as Record<string, unknown>;
  return NextResponse.json({ order: mapOrderRow(updated) });
}
