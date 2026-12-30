import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

export async function GET(req: NextRequest) {
  const db = getDb();
  const sp = req.nextUrl.searchParams;

  const q = (sp.get("q") || "").trim();
  const category = (sp.get("category") || "").trim();
  const brand = (sp.get("brand") || "").trim();
  const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : null;
  const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : null;
  const minRating = sp.get("minRating") ? Number(sp.get("minRating")) : null;
  const inStock = sp.get("inStock") === "true";
  const flag = (sp.get("flag") || "").trim();
  const sort = (sp.get("sort") || "featured").trim();
  const page = Math.max(1, Number(sp.get("page") || 1));
  const limit = Math.min(48, Math.max(1, Number(sp.get("limit") || 12)));
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const params: unknown[] = [];

  if (q) {
    where.push("(p.name LIKE ? OR p.brand LIKE ? OR p.sku LIKE ? OR p.category_slug LIKE ? OR p.short_description LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  if (category && category !== "all") {
    where.push("p.category_slug = ?");
    params.push(category);
  }
  if (brand && brand !== "all") {
    where.push("p.brand = ?");
    params.push(brand);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    where.push("p.price >= ?");
    params.push(minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    where.push("p.price <= ?");
    params.push(maxPrice);
  }
  if (minRating !== null && !Number.isNaN(minRating)) {
    where.push("p.rating >= ?");
    params.push(minRating);
  }
  if (inStock) {
    where.push("p.stock > 0");
  }
  if (flag === "featured") where.push("p.is_featured = 1");
  if (flag === "best_seller") where.push("p.is_best_seller = 1");
  if (flag === "new_arrival") where.push("p.is_new_arrival = 1");
  if (flag === "trending") where.push("p.is_trending = 1");
  if (flag === "offers") where.push("p.is_special_offer = 1");

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  let orderSql = "ORDER BY p.is_featured DESC, p.id DESC";
  if (sort === "price_asc") orderSql = "ORDER BY p.price ASC";
  else if (sort === "price_desc") orderSql = "ORDER BY p.price DESC";
  else if (sort === "newest") orderSql = "ORDER BY p.created_at DESC, p.id DESC";
  else if (sort === "popular") orderSql = "ORDER BY p.review_count DESC, p.rating DESC";
  else if (sort === "rating") orderSql = "ORDER BY p.rating DESC, p.review_count DESC";

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM products p ${whereSql}`)
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       ${whereSql}
       ${orderSql}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Record<string, unknown>[];

  return NextResponse.json({
    products: rows.map(mapProductRow),
    total: totalRow.total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(totalRow.total / limit)),
  });
}
