import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  house_no: z.string().trim().min(1).max(100),
  street: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  is_default: z.boolean().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC")
    .all(user.id) as Record<string, unknown>[];

  return NextResponse.json({
    addresses: rows.map((r) => ({ ...r, is_default: Boolean(r.is_default) })),
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid address" }, { status: 400 });
  }

  const db = getDb();
  if (parsed.data.is_default) {
    db.prepare("UPDATE addresses SET is_default = 0 WHERE user_id = ?").run(user.id);
  }
  const result = db
    .prepare(
      `INSERT INTO addresses (user_id, label, full_name, phone, house_no, street, city, state, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id,
      parsed.data.label,
      parsed.data.full_name,
      parsed.data.phone,
      parsed.data.house_no,
      parsed.data.street,
      parsed.data.city,
      parsed.data.state,
      parsed.data.pincode,
      parsed.data.is_default ? 1 : 0
    );

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id"));
  const db = getDb();
  db.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").run(id, user.id);
  return NextResponse.json({ ok: true });
}
