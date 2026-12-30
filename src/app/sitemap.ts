import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://maheshwarielectricals.example";
  const db = getDb();
  const products = db.prepare("SELECT slug, updated_at FROM products").all() as { slug: string; updated_at: string }[];

  const staticRoutes = [
    "",
    "/shop",
    "/about",
    "/contact",
    "/track-order",
    "/privacy-policy",
    "/terms",
    "/shipping-policy",
    "/refund-policy",
    "/cancellation-policy",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    lastModified: new Date(p.updated_at || Date.now()),
  }));

  return [...staticRoutes, ...productRoutes];
}
