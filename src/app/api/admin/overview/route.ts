import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();

  const totalRevenue = (
    db.prepare("SELECT COALESCE(SUM(total), 0) as v FROM orders WHERE status != 'Cancelled'").get() as { v: number }
  ).v;
  const totalOrders = (db.prepare("SELECT COUNT(*) as v FROM orders").get() as { v: number }).v;
  const totalProducts = (db.prepare("SELECT COUNT(*) as v FROM products").get() as { v: number }).v;
  const totalCustomers = (
    db.prepare("SELECT COUNT(*) as v FROM users WHERE role = 'customer'").get() as { v: number }
  ).v;
  const pendingOrders = (
    db
      .prepare(
        "SELECT COUNT(*) as v FROM orders WHERE status IN ('Order Placed','Order Confirmed','Processing','Shipped','Out for Delivery')"
      )
      .get() as { v: number }
  ).v;
  const completedOrders = (
    db.prepare("SELECT COUNT(*) as v FROM orders WHERE status = 'Delivered'").get() as { v: number }
  ).v;
  const lowStockProducts = db
    .prepare("SELECT id, sku, name, stock, price FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 8")
    .all();

  const recentOrders = db
    .prepare(
      "SELECT id, customer_name, customer_email, total, status, payment_status, created_at FROM orders ORDER BY created_at DESC LIMIT 8"
    )
    .all();

  // Category distribution for analytics chart
  const categoryStats = db
    .prepare(
      `SELECT c.name, COUNT(p.id) as products, COALESCE(SUM(p.stock), 0) as stock
       FROM categories c
       LEFT JOIN products p ON p.category_slug = c.slug
       GROUP BY c.id
       ORDER BY products DESC
       LIMIT 8`
    )
    .all();

  // Order status breakdown for chart
  const statusBreakdown = db
    .prepare("SELECT status, COUNT(*) as count, COALESCE(SUM(total), 0) as revenue FROM orders GROUP BY status")
    .all();

  // Daily revenue series from real orders
  const dailyRevenue = db
    .prepare(
      `SELECT substr(created_at, 1, 10) as date,
              COUNT(*) as orders,
              COALESCE(SUM(total), 0) as revenue
       FROM orders
       WHERE status != 'Cancelled'
       GROUP BY substr(created_at, 1, 10)
       ORDER BY date ASC
       LIMIT 30`
    )
    .all();

  const subscriberCount = (db.prepare("SELECT COUNT(*) as v FROM newsletter_subscribers").get() as { v: number }).v;
  const openMessages = (
    db.prepare("SELECT COUNT(*) as v FROM contact_messages WHERE status = 'open'").get() as { v: number }
  ).v;

  return NextResponse.json({
    kpis: {
      totalRevenue,
      totalOrders,
      totalProducts,
      totalCustomers,
      pendingOrders,
      completedOrders,
      lowStockCount: lowStockProducts.length,
      subscriberCount,
      openMessages,
    },
    lowStockProducts,
    recentOrders,
    categoryStats,
    statusBreakdown,
    dailyRevenue,
  });
}
