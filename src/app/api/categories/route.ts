import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.name ASC`
    )
    .all();

  const brands = db.prepare("SELECT DISTINCT brand FROM products ORDER BY brand ASC").all() as { brand: string }[];

  return NextResponse.json({
    categories,
    brands: brands.map((b) => b.brand),
  });
}
