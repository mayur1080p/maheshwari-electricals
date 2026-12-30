import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();

  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const product = mapProductRow(row);
  const reviews = db
    .prepare(
      "SELECT * FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC"
    )
    .all(product.id);

  const relatedRows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.category_slug = ? AND p.id != ?
       LIMIT 4`
    )
    .all(product.category_slug, product.id) as Record<string, unknown>[];

  const frequentRows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.id != ? AND p.category_slug != ?
       ORDER BY p.is_best_seller DESC, p.rating DESC
       LIMIT 3`
    )
    .all(product.id, product.category_slug) as Record<string, unknown>[];

  return NextResponse.json({
    product,
    reviews,
    related: relatedRows.map(mapProductRow),
    frequentlyBought: frequentRows.map(mapProductRow),
  });
}

const reviewSchema = z.object({
  author_name: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getCurrentUser();
  const db = getDb();

  const product = db.prepare("SELECT id FROM products WHERE slug = ?").get(slug) as { id: number } | undefined;
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const body = await req.json();
  const parsed = reviewSchema.safeParse({
    ...body,
    rating: Number(body.rating),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid review" }, { status: 400 });
  }

  // Verify if user purchased this product
  let isVerified = 0;
  if (user) {
    const orders = db
      .prepare("SELECT items_json FROM orders WHERE user_id = ? AND status != 'Cancelled'")
      .all(user.id) as { items_json: string }[];
    for (const o of orders) {
      const items = JSON.parse(o.items_json) as { product_id: number }[];
      if (items.some((i) => i.product_id === product.id)) {
        isVerified = 1;
        break;
      }
    }
  }

  db.prepare(
    `INSERT INTO reviews (product_id, user_id, author_name, rating, comment, is_verified, is_demo, is_approved)
     VALUES (?, ?, ?, ?, ?, ?, 0, 1)`
  ).run(product.id, user?.id ?? null, parsed.data.author_name, parsed.data.rating, parsed.data.comment, isVerified);

  const stats = db
    .prepare("SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ? AND is_approved = 1")
    .get(product.id) as { avg_rating: number; cnt: number };

  db.prepare("UPDATE products SET rating = ?, review_count = ? WHERE id = ?").run(
    Number((stats.avg_rating || 4.8).toFixed(1)),
    stats.cnt,
    product.id
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
