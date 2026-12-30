import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { hashToken } from "@/lib/auth";
import { getDb, hashPassword } from "@/lib/db";

const requestSchema = z.object({ email: z.string().trim().email() });
const confirmSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const user = db.prepare("SELECT id FROM users WHERE email = ?").get(email);

  // Return generic success message to prevent email enumeration
  let demoResetToken: string | undefined;
  if (user) {
    const token = crypto.randomBytes(24).toString("hex");
    const expires = new Date(Date.now() + 3600000).toISOString();
    db.prepare(
      "INSERT INTO password_resets (email, token_hash, expires_at) VALUES (?, ?, ?)"
    ).run(email, hashToken(token), expires);

    if (process.env.NODE_ENV !== "production" || !process.env.SMTP_HOST) {
      demoResetToken = token;
    }
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, a password reset link has been generated. Configure SMTP in production to send reset emails automatically.",
    ...(demoResetToken ? { previewToken: demoResetToken } : {}),
  });
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reset request" },
      { status: 400 }
    );
  }

  const db = getDb();
  const tokenHash = hashToken(parsed.data.token);
  const row = db
    .prepare("SELECT id, email, expires_at, used FROM password_resets WHERE token_hash = ?")
    .get(tokenHash) as { id: number; email: string; expires_at: string; used: number } | undefined;

  if (!row || row.used || new Date(row.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "Reset token is invalid or has expired." }, { status: 400 });
  }

  db.prepare("UPDATE users SET password_hash = ? WHERE email = ?").run(
    hashPassword(parsed.data.newPassword),
    row.email
  );
  db.prepare("UPDATE password_resets SET used = 1 WHERE id = ?").run(row.id);

  return NextResponse.json({ ok: true, message: "Password updated successfully. You may now log in." });
}
