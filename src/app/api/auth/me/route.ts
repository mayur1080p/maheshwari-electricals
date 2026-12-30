import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isRazorpayConfigured } from "@/lib/razorpay";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({
    user,
    razorpayConfigured: isRazorpayConfigured(),
  });
}
