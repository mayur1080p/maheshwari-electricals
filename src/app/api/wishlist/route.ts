import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

const toggleSchema = z.object({ productId: z.number().int().positive() });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(user.id) as Record<string, unknown>[];

  return NextResponse.json({ items: rows.map(mapProductRow) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid productId" }, { status: 400 });

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?")
    .get(user.id, parsed.data.productId);

  if (existing) {
    db.prepare("DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?").run(
      user.id,
      parsed.data.productId
    );
    return NextResponse.json({ saved: false });
  }

  db.prepare("INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)").run(
    user.id,
    parsed.data.productId
  );
  return NextResponse.json({ saved: true });
}
