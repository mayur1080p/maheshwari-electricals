import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  mapOrderRow,
} from "@/lib/razorpay";

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2).max(100),
  customer_email: z.string().trim().email().max(150),
  customer_phone: z.string().trim().min(7).max(20),
  address: z.object({
    house_no: z.string().trim().min(1).max(100),
    street: z.string().trim().min(2).max(200),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  }),
  payment_method: z.enum(["cod", "razorpay_upi", "razorpay_card", "razorpay_netbanking"]),
  coupon_code: z.string().trim().optional().nullable(),
  notes: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .min(1, "Your cart is empty"),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC")
    .all(user.id, user.email.toLowerCase()) as Record<string, unknown>[];

  return NextResponse.json({ orders: rows.map(mapOrderRow) });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid order information" },
        { status: 400 }
      );
    }

    const isOnlinePayment = parsed.data.payment_method !== "cod";
    if (isOnlinePayment && !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Online payments (UPI/Card/Net Banking) require Razorpay API keys in .env.local. Please choose Cash on Delivery or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
          razorpayConfigured: false,
        },
        { status: 503 }
      );
    }

    const db = getDb();

    // Server-side item lookup & pricing (never trust client totals)
    let subtotal = 0;
    const orderItems: {
      product_id: number;
      sku: string;
      name: string;
      slug: string;
      brand: string;
      image: string;
      price: number;
      quantity: number;
    }[] = [];

    for (const reqItem of parsed.data.items) {
      const p = db
        .prepare("SELECT * FROM products WHERE id = ?")
        .get(reqItem.productId) as
        | {
            id: number;
            sku: string;
            name: string;
            slug: string;
            brand: string;
            images_json: string;
            price: number;
            stock: number;
          }
        | undefined;
      if (!p) {
        return NextResponse.json({ error: "One or more products are no longer available." }, { status: 400 });
      }
      if (p.stock < reqItem.quantity) {
        return NextResponse.json(
          { error: `Only ${p.stock} unit(s) of "${p.name}" left in stock.` },
          { status: 400 }
        );
      }
      const images = JSON.parse(p.images_json || "[]") as string[];
      orderItems.push({
        product_id: p.id,
        sku: p.sku,
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        image: images[0] || "/images/prod-switches.jpg",
        price: p.price,
        quantity: reqItem.quantity,
      });
      subtotal += p.price * reqItem.quantity;
    }

    // Server-side coupon validation
    let discount = 0;
    let appliedCoupon: string | null = null;
    if (parsed.data.coupon_code) {
      const coupon = db
        .prepare("SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1")
        .get(parsed.data.coupon_code.toUpperCase()) as
        | {
            id: number;
            code: string;
            discount_type: "percent" | "fixed";
            discount_value: number;
            min_order_value: number;
            max_discount: number | null;
            usage_limit: number | null;
            used_count: number;
            expires_at: string | null;
          }
        | undefined;
      if (
        coupon &&
        subtotal >= coupon.min_order_value &&
        (!coupon.expires_at || new Date(coupon.expires_at).getTime() >= Date.now()) &&
        (!coupon.usage_limit || coupon.used_count < coupon.usage_limit)
      ) {
        discount =
          coupon.discount_type === "percent"
            ? (subtotal * coupon.discount_value) / 100
            : coupon.discount_value;
        if (coupon.max_discount !== null) discount = Math.min(discount, coupon.max_discount);
        discount = Math.min(Math.round(discount), subtotal);
        appliedCoupon = coupon.code;
      }
    }

    const thresholdSetting = db.prepare("SELECT value FROM site_settings WHERE key = 'free_shipping_threshold'").get() as { value: string } | undefined;
    const feeSetting = db.prepare("SELECT value FROM site_settings WHERE key = 'standard_shipping_fee'").get() as { value: string } | undefined;
    const freeThreshold = Number(thresholdSetting?.value || 2999);
    const stdFee = Number(feeSetting?.value || 149);

    const netSubtotal = subtotal - discount;
    const shippingFee = netSubtotal >= freeThreshold ? 0 : stdFee;
    const total = Math.max(0, netSubtotal + shippingFee);

    const orderId = `ME-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    let razorpayOrder: { id: string; amount: number; currency: string; keyId: string } | null = null;

    if (isOnlinePayment) {
      razorpayOrder = await createRazorpayOrder({
        amountInRupees: total,
        receipt: orderId,
        notes: { customer_email: parsed.data.customer_email },
      });
    }

    const statusHistory = [
      {
        status: "Order Placed",
        note: isOnlinePayment
          ? "Order initialized — awaiting verified payment confirmation."
          : "Order placed with Cash on Delivery.",
        timestamp: new Date().toISOString(),
      },
    ];

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO orders (
          id, user_id, customer_name, customer_email, customer_phone,
          address_json, items_json, subtotal, discount, coupon_code, shipping_fee, total,
          payment_method, payment_status, razorpay_order_id, status, status_history_json, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Order Placed', ?, ?)`
      ).run(
        orderId,
        user?.id ?? null,
        parsed.data.customer_name,
        parsed.data.customer_email.toLowerCase(),
        parsed.data.customer_phone,
        JSON.stringify(parsed.data.address),
        JSON.stringify(orderItems),
        subtotal,
        discount,
        appliedCoupon,
        shippingFee,
        total,
        parsed.data.payment_method,
        "pending",
        razorpayOrder?.id ?? null,
        JSON.stringify(statusHistory),
        parsed.data.notes || ""
      );

      // Decrement stock for COD orders immediately; for online payments decrement on verified payment
      if (!isOnlinePayment) {
        const dec = db.prepare("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?");
        for (const item of orderItems) {
          dec.run(item.quantity, item.product_id);
        }
        if (appliedCoupon) {
          db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE code = ?").run(appliedCoupon);
        }
        if (user) {
          db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(user.id);
        }
      }
    });
    tx();

    const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as Record<string, unknown>;
    return NextResponse.json(
      {
        order: mapOrderRow(row),
        razorpay: razorpayOrder,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: "Could not create order. Please try again." }, { status: 500 });
  }
}
