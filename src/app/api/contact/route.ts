import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().max(20).optional().default(""),
  subject: z.string().trim().max(150).optional().default("General Inquiry"),
  message: z.string().trim().min(10, "Please share a brief message (at least 10 characters)").max(2000),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid inquiry" }, { status: 400 });
  }

  const db = getDb();
  db.prepare(
    "INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)"
  ).run(
    parsed.data.name,
    parsed.data.email.toLowerCase(),
    parsed.data.phone,
    parsed.data.subject,
    parsed.data.message
  );

  return NextResponse.json({
    ok: true,
    message: "Your inquiry has been received. Our team will respond within one business day.",
  });
}
