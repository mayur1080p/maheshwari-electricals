import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { mapOrderRow } from "@/lib/razorpay";

const trackSchema = z.object({
  orderId: z.string().trim().min(4),
  contact: z.string().trim().min(5),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter your Order ID and registered email or phone number." }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .prepare("SELECT * FROM orders WHERE UPPER(id) = ?")
    .get(parsed.data.orderId.toUpperCase()) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "No order found matching that Order ID and contact." }, { status: 404 });
  }

  const inputContact = parsed.data.contact.toLowerCase().replace(/\s+/g, "");
  const orderEmail = String(row.customer_email).toLowerCase();
  const orderPhone = String(row.customer_phone).replace(/\s+/g, "");

  const phoneMatch =
    orderPhone.length >= 6 &&
    inputContact.length >= 6 &&
    (orderPhone.endsWith(inputContact.slice(-8)) || inputContact.endsWith(orderPhone.slice(-8)));

  if (inputContact !== orderEmail && !phoneMatch) {
    return NextResponse.json({ error: "Verification failed. Email or phone does not match this order." }, { status: 403 });
  }

  return NextResponse.json({ order: mapOrderRow(row) });
}
