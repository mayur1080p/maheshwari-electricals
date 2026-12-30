import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const customers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
              COUNT(o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total ELSE 0 END), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all();

  const coupons = db.prepare("SELECT * FROM coupons ORDER BY id DESC").all();
  const reviews = db
    .prepare(
      `SELECT r.*, p.name as product_name
       FROM reviews r
       LEFT JOIN products p ON p.id = r.product_id
       ORDER BY r.created_at DESC`
    )
    .all();
  const messages = db.prepare("SELECT * FROM contact_messages ORDER BY created_at DESC").all();
  const subscribers = db.prepare("SELECT * FROM newsletter_subscribers ORDER BY created_at DESC").all();
  const settingsRows = db.prepare("SELECT key, value FROM site_settings").all() as { key: string; value: string }[];
  const settings = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));
  const banners = db.prepare("SELECT * FROM banners ORDER BY display_order ASC").all();

  return NextResponse.json({
    customers,
    coupons,
    reviews,
    messages,
    subscribers,
    settings,
    banners,
  });
}

const actionSchema = z.object({
  resource: z.enum(["coupon", "review", "setting", "message", "banner"]),
  action: z.enum(["create", "update", "delete"]),
  data: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });
  }

  const db = getDb();
  const { resource, action, data } = parsed.data;

  try {
    if (resource === "coupon") {
      if (action === "create") {
        db.prepare(
          `INSERT INTO coupons (code, discount_type, discount_value, min_order_value, max_discount, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`
        ).run(
          String(data.code || "").toUpperCase().trim(),
          data.discount_type === "fixed" ? "fixed" : "percent",
          Number(data.discount_value || 0),
          Number(data.min_order_value || 0),
          data.max_discount ? Number(data.max_discount) : null
        );
      } else if (action === "update") {
        db.prepare("UPDATE coupons SET is_active = ? WHERE id = ?").run(data.is_active ? 1 : 0, Number(data.id));
      } else if (action === "delete") {
        db.prepare("DELETE FROM coupons WHERE id = ?").run(Number(data.id));
      }
    } else if (resource === "review") {
      if (action === "update") {
        db.prepare("UPDATE reviews SET is_approved = ? WHERE id = ?").run(data.is_approved ? 1 : 0, Number(data.id));
      } else if (action === "delete") {
        db.prepare("DELETE FROM reviews WHERE id = ?").run(Number(data.id));
      }
    } else if (resource === "message") {
      if (action === "update") {
        db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(String(data.status || "resolved"), Number(data.id));
      } else if (action === "delete") {
        db.prepare("DELETE FROM contact_messages SET id = ?").run(Number(data.id));
      }
    } else if (resource === "setting") {
      const upsert = db.prepare(
        "INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      );
      for (const [k, v] of Object.entries(data)) {
        upsert.run(k, String(v));
      }
    } else if (resource === "banner") {
      if (action === "update") {
        db.prepare(
          "UPDATE banners SET title = ?, subtitle = ?, cta_text = ?, cta_href = ?, is_active = ? WHERE id = ?"
        ).run(
          String(data.title || ""),
          String(data.subtitle || ""),
          String(data.cta_text || "EXPLORE COLLECTION"),
          String(data.cta_href || "/shop"),
          data.is_active ? 1 : 0,
          Number(data.id || 1)
        );
      }
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin management error:", err);
    return NextResponse.json({ error: "Operation failed. Please check your inputs." }, { status: 400 });
  }
}
