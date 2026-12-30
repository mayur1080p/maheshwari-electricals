import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().min(0),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid coupon code." }, { status: 400 });
  }

  const db = getDb();
  const code = parsed.data.code.toUpperCase();
  const coupon = db
    .prepare("SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1")
    .get(code) as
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

  if (!coupon) {
    return NextResponse.json({ error: "Coupon code not found or inactive." }, { status: 404 });
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This coupon code has expired." }, { status: 400 });
  }
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
    return NextResponse.json({ error: "This coupon usage limit has been reached." }, { status: 400 });
  }
  if (parsed.data.subtotal < coupon.min_order_value) {
    return NextResponse.json(
      { error: `Minimum order value of ₹${coupon.min_order_value.toLocaleString("en-IN")} required.` },
      { status: 400 }
    );
  }

  let discount =
    coupon.discount_type === "percent"
      ? (parsed.data.subtotal * coupon.discount_value) / 100
      : coupon.discount_value;

  if (coupon.max_discount !== null) {
    discount = Math.min(discount, coupon.max_discount);
  }
  discount = Math.min(Math.round(discount), parsed.data.subtotal);

  return NextResponse.json({
    valid: true,
    code: coupon.code,
    discount,
    description:
      coupon.discount_type === "percent"
        ? `${coupon.discount_value}% off applied`
        : `₹${coupon.discount_value} flat discount applied`,
  });
}
