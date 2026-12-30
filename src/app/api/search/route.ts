import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mapProductRow } from "@/lib/razorpay";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const db = getDb();

  const popular = [
    "Modular Switches",
    "LED Downlight",
    "BLDC Fan",
    "Copper Wire",
    "MCB 32A",
    "Smart Dimmer",
  ];

  if (!q) {
    const trending = db
      .prepare("SELECT * FROM products WHERE is_trending = 1 LIMIT 4")
      .all() as Record<string, unknown>[];
    return NextResponse.json({
      products: trending.map(mapProductRow),
      popular,
    });
  }

  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON c.slug = p.category_slug
       WHERE p.name LIKE ? OR p.brand LIKE ? OR p.sku LIKE ? OR c.name LIKE ? OR p.short_description LIKE ?
       LIMIT 8`
    )
    .all(like, like, like, like, like) as Record<string, unknown>[];

  return NextResponse.json({
    products: rows.map(mapProductRow),
    popular,
  });
}
