"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";

export default function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, toast } = useStore();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; description: string } | null>(null);
  const [applying, setApplying] = useState(false);

  const freeThreshold = 2999;
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, cartSubtotal) : 0;
  const netSubtotal = Math.max(0, cartSubtotal - discount);
  const shippingFee = cart.length === 0 ? 0 : netSubtotal >= freeThreshold ? 0 : 149;
  const total = netSubtotal + shippingFee;

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        discount?: number;
        description?: string;
        error?: string;
      };
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        toast(data.error || "Invalid coupon code", "error");
        return;
      }
      setAppliedCoupon({
        code: data.code!,
        discount: data.discount!,
        description: data.description!,
      });
      toast(`Coupon ${data.code} applied!`, "success");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="bg-[#f5f5f7] min-h-screen py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
            Shopping Bag
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a]">
            Your Cart
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#e5e5e7] p-14 text-center max-w-xl mx-auto">
            <div className="h-16 w-16 rounded-full bg-[#f5f5f7] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="h-7 w-7 text-[#8e8e93]" />
            </div>
            <h2 className="text-xl font-bold text-[#08080a] mb-2">Your cart is empty</h2>
            <p className="text-sm text-[#62656d] mb-6">
              Browse our curated electrical catalog to add switches, LED lighting, wires, or fans.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a]"
            >
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Items */}
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => {
                const p = item.product;
                if (!p) return null;
                return (
                  <div
                    key={item.productId}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-5 rounded-2xl bg-white border border-[#e5e5e7] p-5"
                  >
                    <Link
                      href={`/product/${p.slug}`}
                      className="h-24 w-24 rounded-xl bg-[#f5f5f7] overflow-hidden shrink-0 border border-[#e5e5e7]"
                    >
                      <img
                        src={p.images[0] || "/images/prod-switches.jpg"}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a6802e]">
                        {p.brand} · {p.sku}
                      </p>
                      <Link
                        href={`/product/${p.slug}`}
                        className="text-base font-bold text-[#08080a] hover:text-[#a6802e]"
                      >
                        {p.name}
                      </Link>
                      <p className="text-sm font-semibold text-[#62656d] mt-1">
                        {formatINR(p.price)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto">
                      <div className="inline-flex items-center rounded-full border border-[#e5e5e7] bg-[#f5f5f7]">
                        <button
                          onClick={() => void updateCartQuantity(item.productId, item.quantity - 1)}
                          className="p-2 hover:text-[#a6802e] cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => void updateCartQuantity(item.productId, item.quantity + 1)}
                          className="p-2 hover:text-[#a6802e] cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-base font-bold text-[#08080a] w-24 text-right tabular-nums">
                        {formatINR(p.price * item.quantity)}
                      </span>
                      <button
                        onClick={() => void removeFromCart(item.productId)}
                        className="text-[#8e8e93] hover:text-red-600 p-1 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-7 space-y-6 shadow-sm">
                <h2 className="text-lg font-bold text-[#08080a]">Order Summary</h2>

                {/* Coupon */}
                <form onSubmit={applyCoupon} className="space-y-2">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#62656d] flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[#c9a24b]" /> Coupon Code
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Try MAHESHWARI10"
                      className="flex-1 rounded-full border border-[#e5e5e7] bg-[#f5f5f7] px-4 py-2 text-xs uppercase outline-none focus:border-[#c9a24b]"
                    />
                    <button
                      type="submit"
                      disabled={applying}
                      className="rounded-full bg-[#08080a] text-white px-5 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <p className="text-xs text-emerald-700 font-medium">
                      {appliedCoupon.code}: {appliedCoupon.description}
                    </p>
                  )}
                </form>

                <div className="space-y-3 text-sm pt-2 border-t border-[#e5e5e7]">
                  <div className="flex justify-between text-[#62656d]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#0d0e10]">{formatINR(cartSubtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span className="font-semibold">−{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#62656d]">
                    <span>Shipping</span>
                    <span className="font-semibold text-[#0d0e10]">
                      {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#08080a] pt-3 border-t border-[#e5e5e7]">
                    <span>Total</span>
                    <span>{formatINR(total)}</span>
                  </div>
                </div>

                <Link
                  href={appliedCoupon ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}` : "/checkout"}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] py-4 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/shop"
                  className="block text-center text-xs font-medium text-[#62656d] hover:text-[#08080a]"
                >
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
