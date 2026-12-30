"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatINR } from "@/lib/types";
import { useStore } from "./StoreProvider";

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  const freeThreshold = 2999;
  const remaining = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="fixed inset-y-0 right-0 z-[90] w-full max-w-md bg-white shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#e5e5e7] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#c9a24b]" />
                <h2 className="text-base font-bold tracking-tight text-[#08080a]">
                  Your Cart ({cartCount})
                </h2>
              </div>
              <button
                onClick={() => setCartDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-[#f5f5f7] text-[#0d0e10] cursor-pointer"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping bar */}
            {cart.length > 0 && (
              <div className="px-6 py-3 bg-[#f5f5f7] border-b border-[#e5e5e7]">
                <p className="text-xs font-medium text-[#0d0e10] mb-1.5">
                  {remaining === 0 ? (
                    <span className="text-emerald-700 font-semibold">
                      Complimentary shipping unlocked on your order.
                    </span>
                  ) : (
                    <>
                      Add <span className="font-bold">{formatINR(remaining)}</span> more for complimentary delivery.
                    </>
                  )}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#e5e5e7] overflow-hidden">
                  <div
                    className="h-full bg-[#c9a24b] transition-all duration-500"
                    style={{ width: `${Math.min(100, (cartSubtotal / freeThreshold) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-4">
                    <ShoppingBag className="h-7 w-7 text-[#8e8e93]" />
                  </div>
                  <p className="text-base font-semibold text-[#08080a] mb-1">Your cart is empty</p>
                  <p className="text-xs text-[#62656d] max-w-[240px] mb-6">
                    Explore precision electrical products designed for safety, performance, and architectural elegance.
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="rounded-full bg-[#08080a] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors"
                  >
                    Explore Products
                  </Link>
                </div>
              ) : (
                cart.map((item) => {
                  const p = item.product;
                  if (!p) return null;
                  return (
                    <div
                      key={item.productId}
                      className="flex gap-4 pb-4 border-b border-[#e5e5e7] last:border-b-0"
                    >
                      <Link
                        href={`/product/${p.slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="h-20 w-20 rounded-xl bg-[#f5f5f7] overflow-hidden shrink-0 border border-[#e5e5e7]"
                      >
                        <img
                          src={p.images[0] || "/images/prod-switches.jpg"}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/product/${p.slug}`}
                            onClick={() => setCartDrawerOpen(false)}
                            className="text-sm font-semibold text-[#0d0e10] line-clamp-2 hover:text-[#a6802e]"
                          >
                            {p.name}
                          </Link>
                          <button
                            onClick={() => void removeFromCart(item.productId)}
                            className="text-[#8e8e93] hover:text-red-600 p-1 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[#62656d] mt-0.5">{p.brand}</p>
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center rounded-full border border-[#e5e5e7] bg-[#f5f5f7]">
                            <button
                              onClick={() => void updateCartQuantity(item.productId, item.quantity - 1)}
                              className="p-1.5 hover:text-[#a6802e] cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => void updateCartQuantity(item.productId, item.quantity + 1)}
                              className="p-1.5 hover:text-[#a6802e] cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-[#08080a] tabular-nums">
                            {formatINR(p.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-[#e5e5e7] bg-[#f5f5f7]/60 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#62656d]">Subtotal</span>
                  <span className="text-lg font-bold text-[#08080a]">{formatINR(cartSubtotal)}</span>
                </div>
                <p className="text-[11px] text-[#62656d]">
                  Coupon codes and delivery charges are calculated at checkout.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-flex items-center justify-center rounded-full border border-[#08080a] py-3 text-xs font-semibold uppercase tracking-wider text-[#08080a] hover:bg-[#08080a] hover:text-white transition-colors"
                  >
                    View Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#08080a] py-3 text-xs font-semibold uppercase tracking-wider text-[#e0bf72] hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors"
                  >
                    Checkout <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
