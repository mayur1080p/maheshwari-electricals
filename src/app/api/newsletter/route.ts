import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid email" }, { status: 400 });
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  db.prepare("INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)").run(email);
  return NextResponse.json({ ok: true, message: "Thank you for subscribing to Maheshwari Electricals updates." });
}
