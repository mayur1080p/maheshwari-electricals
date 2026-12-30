import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";
import type { Banner, Category, Review } from "@/lib/types";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();

  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY c.display_order ASC`
    )
    .all() as Category[];

  const productRows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ORDER BY p.is_featured DESC, p.id DESC`
    )
    .all() as Record<string, unknown>[];

  const reviews = db
    .prepare("SELECT * FROM reviews WHERE is_approved = 1 ORDER BY id ASC LIMIT 4")
    .all() as Review[];

  const banner = db
    .prepare("SELECT * FROM banners WHERE is_active = 1 ORDER BY display_order ASC LIMIT 1")
    .get() as Banner | undefined;

  return (
    <HomeClient
      categories={categories}
      products={productRows.map(mapProductRow)}
      reviews={reviews}
      banner={banner ?? null}
    />
  );
}
