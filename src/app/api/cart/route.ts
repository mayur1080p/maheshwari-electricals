import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

const itemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ci.quantity, p.*, c.name as category_name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE ci.user_id = ?
       ORDER BY ci.updated_at DESC`
    )
    .all(user.id) as Record<string, unknown>[];

  const items = rows.map((r) => ({
    productId: Number(r.id),
    quantity: Number(r.quantity),
    product: mapProductRow(r),
  }));

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = itemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart item" }, { status: 400 });
  }

  const db = getDb();
  const product = db.prepare("SELECT id, stock FROM products WHERE id = ?").get(parsed.data.productId) as
    | { id: number; stock: number }
    | undefined;
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const qty = Math.min(parsed.data.quantity, Math.max(1, product.stock));
  db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity, updated_at = datetime('now')`
  ).run(user.id, parsed.data.productId, qty);

  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const items = z.array(itemSchema).safeParse(body.items || []);
  if (!items.success) return NextResponse.json({ error: "Invalid items" }, { status: 400 });

  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity, updated_at = datetime('now')`
  );
  const tx = db.transaction((list: { productId: number; quantity: number }[]) => {
    for (const item of list) {
      const exists = db.prepare("SELECT stock FROM products WHERE id = ?").get(item.productId) as { stock: number } | undefined;
      if (exists && exists.stock > 0) {
        upsert.run(user.id, item.productId, Math.min(item.quantity, exists.stock));
      }
    }
  });
  tx(items.data);

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const productId = url.searchParams.get("productId");
  const db = getDb();

  if (productId) {
    db.prepare("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?").run(user.id, Number(productId));
  } else {
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
  }
  return NextResponse.json({ ok: true });
}
