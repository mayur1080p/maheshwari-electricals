"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, ShieldCheck, ShoppingBag, Star, X } from "lucide-react";
import { formatINR } from "@/lib/types";
import { useStore } from "./StoreProvider";

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    wishlistIds,
  } = useStore();

  const p = quickViewProduct;
  const isSaved = p ? wishlistIds.includes(p.id) : false;

  return (
    <AnimatePresence>
      {p && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setQuickViewProduct(null)}
          className="fixed inset-0 z-[95] bg-[#08080a]/75 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-3xl bg-white overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
          >
            <button
              onClick={() => setQuickViewProduct(null)}
              className="absolute top-4 right-4 z-10 h-9 w-9 rounded-full bg-white/90 border border-[#e5e5e7] flex items-center justify-center text-[#08080a] hover:bg-[#08080a] hover:text-white transition-colors cursor-pointer"
              aria-label="Close quick view"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="bg-[#f5f5f7] aspect-square md:aspect-auto">
              <img
                src={p.images[0] || "/images/prod-switches.jpg"}
                alt={p.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#a6802e] mb-1">
                  {p.brand} · {p.sku}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-[#08080a] leading-tight mb-2">
                  {p.name}
                </h3>
                <div className="flex items-center gap-3 mb-4">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#08080a]">
                    <Star className="h-3.5 w-3.5 fill-[#c9a24b] text-[#c9a24b]" />
                    {p.rating.toFixed(1)} ({p.review_count})
                  </span>
                  <span className={`text-xs font-medium ${p.stock > 0 ? "text-emerald-700" : "text-red-600"}`}>
                    {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                  </span>
                </div>
                <div className="flex items-baseline gap-2.5 mb-4">
                  <span className="text-2xl font-bold text-[#08080a]">{formatINR(p.price)}</span>
                  {p.original_price > p.price && (
                    <>
                      <span className="text-sm text-[#8e8e93] line-through">
                        {formatINR(p.original_price)}
                      </span>
                      <span className="text-xs font-semibold text-[#a6802e]">
                        Save {p.discount_percent}%
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-[#62656d] leading-relaxed mb-5">{p.short_description}</p>
                <div className="flex items-center gap-2 text-xs text-[#62656d] mb-6">
                  <ShieldCheck className="h-4 w-4 text-[#c9a24b]" />
                  {p.warranty}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex gap-2.5">
                  <button
                    onClick={() => {
                      void addToCart(p, 1);
                      setQuickViewProduct(null);
                    }}
                    disabled={p.stock <= 0}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#08080a] text-white py-3 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" /> Add to Cart
                  </button>
                  <button
                    onClick={() => void toggleWishlist(p)}
                    className={`h-11 w-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                      isSaved
                        ? "bg-[#08080a] text-[#c9a24b] border-[#08080a]"
                        : "border-[#e5e5e7] text-[#08080a] hover:border-[#08080a]"
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? "fill-[#c9a24b]" : ""}`} />
                  </button>
                </div>
                <Link
                  href={`/product/${p.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="block text-center text-xs font-semibold uppercase tracking-wider text-[#62656d] hover:text-[#08080a] py-2"
                >
                  View Full Specifications →
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
