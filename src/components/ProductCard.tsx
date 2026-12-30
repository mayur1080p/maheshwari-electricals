"use client";

import React from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingBag, Star } from "lucide-react";
import { formatINR, type Product } from "@/lib/types";
import { useStore } from "./StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, wishlistIds, setQuickViewProduct } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const imageSrc = product.images[0] || "/images/prod-switches.jpg";

  return (
    <article className="group relative flex flex-col rounded-2xl bg-white border border-[#e5e5e7] overflow-hidden transition-all duration-300 hover:shadow-[0_18px_45px_-20px_rgba(8,8,10,0.22)] hover:-translate-y-0.5">
      {/* Image area */}
      <div className="relative aspect-square bg-[#f5f5f7] overflow-hidden">
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.discount_percent > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#08080a] text-[#e0bf72] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1">
              {product.discount_percent}% OFF
            </span>
          )}
          {product.is_new_arrival && (
            <span className="inline-flex items-center rounded-full bg-white/90 backdrop-blur text-[#0d0e10] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 border border-black/5">
              New
            </span>
          )}
        </div>

        {/* Action icons */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={() => void toggleWishlist(product)}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            className={`h-9 w-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-all cursor-pointer ${
              isSaved
                ? "bg-[#08080a] text-[#c9a24b] border-[#08080a]"
                : "bg-white/90 text-[#0d0e10] border-black/10 hover:bg-[#08080a] hover:text-white"
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-[#c9a24b]" : ""}`} />
          </button>
          <button
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view"
            className="h-9 w-9 rounded-full flex items-center justify-center bg-white/90 text-[#0d0e10] border border-black/10 backdrop-blur-md transition-all hover:bg-[#08080a] hover:text-white sm:opacity-0 sm:translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Low / out of stock badge */}
        {product.stock <= 0 ? (
          <div className="absolute inset-x-0 bottom-0 bg-[#08080a]/80 backdrop-blur-sm py-1.5 text-center text-[11px] font-medium tracking-wider uppercase text-white">
            Out of Stock
          </div>
        ) : product.stock <= 8 ? (
          <div className="absolute bottom-3 left-3 rounded-full bg-amber-950/85 text-amber-200 px-2.5 py-0.5 text-[10px] font-medium backdrop-blur-sm">
            Only {product.stock} left
          </div>
        ) : null}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a6802e]">
            {product.brand}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0d0e10]">
            <Star className="h-3.5 w-3.5 fill-[#c9a24b] text-[#c9a24b]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="text-[15px] font-semibold text-[#0d0e10] leading-snug line-clamp-2 hover:text-[#a6802e] transition-colors mb-2"
        >
          {product.name}
        </Link>

        <p className="text-xs text-[#62656d] line-clamp-2 mb-4 flex-1">
          {product.short_description}
        </p>

        {/* Price + stock */}
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-[#08080a] tracking-tight">
              {formatINR(product.price)}
            </span>
            {product.original_price > product.price && (
              <span className="text-xs text-[#8e8e93] line-through">
                {formatINR(product.original_price)}
              </span>
            )}
          </div>
          <span
            className={`text-[11px] font-medium ${
              product.stock > 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {product.stock > 0 ? "In Stock" : "Sold Out"}
          </span>
        </div>

        <button
          onClick={() => void addToCart(product, 1)}
          disabled={product.stock <= 0}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#08080a] text-white py-2.5 px-4 text-xs font-semibold tracking-[0.08em] uppercase transition-all hover:bg-[#c9a24b] hover:text-[#08080a] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Add to Cart
        </button>
      </div>
    </article>
  );
}
