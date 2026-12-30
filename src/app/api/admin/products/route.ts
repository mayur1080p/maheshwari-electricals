import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

const productSchema = z.object({
  id: z.number().int().positive().optional(),
  sku: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(1).max(80),
  category_slug: z.string().trim().min(1).max(80),
  short_description: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  price: z.number().positive(),
  original_price: z.number().positive(),
  stock: z.number().int().min(0),
  warranty: z.string().trim().max(160).optional().default("2 Years Manufacturer Warranty"),
  images: z.array(z.string().trim()).min(1).default(["/images/prod-switches.jpg"]),
  specs: z.record(z.string(), z.string()).optional().default({}),
  features: z.array(z.string()).optional().default([]),
  is_featured: z.boolean().optional().default(false),
  is_best_seller: z.boolean().optional().default(false),
  is_new_arrival: z.boolean().optional().default(false),
  is_trending: z.boolean().optional().default(false),
  is_special_offer: z.boolean().optional().default(false),
});

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ORDER BY p.id DESC`
    )
    .all() as Record<string, unknown>[];
  return NextResponse.json({ products: rows.map(mapProductRow) });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse({
      ...body,
      price: Number(body.price),
      original_price: Number(body.original_price || body.price),
      stock: Number(body.stock),
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid product data" }, { status: 400 });
    }

    const p = parsed.data;
    const discount =
      p.original_price > p.price
        ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
        : 0;
    const slug = `${slugify(p.name)}-${Math.floor(100 + Math.random() * 900)}`;

    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO products (
          sku, name, slug, brand, category_slug, short_description, description,
          price, original_price, discount_percent, stock, images_json, specs_json,
          features_json, warranty, is_featured, is_best_seller, is_new_arrival,
          is_trending, is_special_offer, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
      )
      .run(
        p.sku,
        p.name,
        slug,
        p.brand,
        p.category_slug,
        p.short_description,
        p.description,
        p.price,
        p.original_price,
        discount,
        p.stock,
        JSON.stringify(p.images),
        JSON.stringify(p.specs),
        JSON.stringify(p.features),
        p.warranty,
        p.is_featured ? 1 : 0,
        p.is_best_seller ? 1 : 0,
        p.is_new_arrival ? 1 : 0,
        p.is_trending ? 1 : 0,
        p.is_special_offer ? 1 : 0
      );

    const created = db.prepare("SELECT * FROM products WHERE id = ?").get(result.lastInsertRowid) as Record<string, unknown>;
    return NextResponse.json({ product: mapProductRow(created) }, { status: 201 });
  } catch (err) {
    console.error("Create product error:", err);
    return NextResponse.json({ error: "Could not create product (ensure SKU is unique)." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Missing product id" }, { status: 400 });

  const parsed = productSchema.safeParse({
    ...body,
    id,
    price: Number(body.price),
    original_price: Number(body.original_price || body.price),
    stock: Number(body.stock),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid product data" }, { status: 400 });
  }

  const p = parsed.data;
  const discount =
    p.original_price > p.price
      ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
      : 0;

  const db = getDb();
  db.prepare(
    `UPDATE products SET
      sku = ?, name = ?, brand = ?, category_slug = ?, short_description = ?, description = ?,
      price = ?, original_price = ?, discount_percent = ?, stock = ?, images_json = ?,
      specs_json = ?, features_json = ?, warranty = ?, is_featured = ?, is_best_seller = ?,
      is_new_arrival = ?, is_trending = ?, is_special_offer = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    p.sku,
    p.name,
    p.brand,
    p.category_slug,
    p.short_description,
    p.description,
    p.price,
    p.original_price,
    discount,
    p.stock,
    JSON.stringify(p.images),
    JSON.stringify(p.specs),
    JSON.stringify(p.features),
    p.warranty,
    p.is_featured ? 1 : 0,
    p.is_best_seller ? 1 : 0,
    p.is_new_arrival ? 1 : 0,
    p.is_trending ? 1 : 0,
    p.is_special_offer ? 1 : 0,
    id
  );

  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(id) as Record<string, unknown>;
  return NextResponse.json({ product: mapProductRow(updated) });
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
