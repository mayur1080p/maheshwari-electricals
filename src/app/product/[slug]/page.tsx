"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import { formatINR, type Product, type Review } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    wishlistIds,
    recordRecentlyViewed,
    recentlyViewed,
    user,
    toast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [frequentlyBought, setFrequentlyBought] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);

  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    if (user?.name) setRevName(user.name);
  }, [user]);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${params.slug}`);
      if (!res.ok) {
        setProduct(null);
        return;
      }
      const data = (await res.json()) as {
        product: Product;
        reviews: Review[];
        related: Product[];
        frequentlyBought: Product[];
      };
      setProduct(data.product);
      setReviews(data.reviews);
      setRelated(data.related);
      setFrequentlyBought(data.frequentlyBought);
      setActiveImage(0);
      recordRecentlyViewed(data.product);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.slug]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingRev(true);
    try {
      const res = await fetch(`/api/products/${product.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error || "Could not submit review", "error");
        return;
      }
      setRevComment("");
      toast("Review submitted — thank you!", "success");
      await loadProduct();
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="aspect-square rounded-3xl bg-[#f5f5f7] animate-pulse" />
          <div className="space-y-4">
            <div className="h-6 w-40 rounded bg-[#f5f5f7] animate-pulse" />
            <div className="h-10 w-3/4 rounded bg-[#f5f5f7] animate-pulse" />
            <div className="h-24 w-full rounded bg-[#f5f5f7] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#08080a] mb-2">Product Not Found</h1>
        <p className="text-sm text-[#62656d] mb-6">
          This product may have been removed or the URL is incorrect.
        </p>
        <Link
          href="/shop"
          className="rounded-full bg-[#08080a] text-white px-7 py-3 text-xs font-semibold uppercase tracking-wider"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product.id);
  const currentImg = product.images[activeImage] || product.images[0] || "/images/prod-switches.jpg";
  const otherRecent = recentlyViewed.filter((p) => p.id !== product.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    description: product.description,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumbs */}
      <div className="border-b border-[#e5e5e7] bg-[#f5f5f7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-[#62656d] flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-[#08080a]">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#08080a]">Shop</Link>
          <span>/</span>
          <Link href={`/shop?category=${product.category_slug}`} className="hover:text-[#08080a]">
            {product.category_name || product.category_slug}
          </Link>
          <span>/</span>
          <span className="text-[#08080a] font-medium truncate">{product.name}</span>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onMouseEnter={() => setZoomed(true)}
              onMouseLeave={() => setZoomed(false)}
              className="relative aspect-square rounded-3xl bg-[#f5f5f7] border border-[#e5e5e7] overflow-hidden cursor-zoom-in"
            >
              <img
                src={currentImg}
                alt={product.name}
                className={`w-full h-full object-cover transition-transform duration-500 ${
                  zoomed ? "scale-125" : "scale-100"
                }`}
              />
              {product.discount_percent > 0 && (
                <span className="absolute top-4 left-4 rounded-full bg-[#08080a] text-[#e0bf72] px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  {product.discount_percent}% OFF
                </span>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={img + i}
                    onClick={() => setActiveImage(i)}
                    className={`h-20 w-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                      activeImage === i ? "border-[#c9a24b]" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#a6802e]">
                {product.brand}
              </span>
              <span className="text-xs font-mono text-[#62656d] bg-[#f5f5f7] px-2.5 py-1 rounded-md">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a] leading-tight mb-4">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-6">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#08080a]">
                <Star className="h-4 w-4 fill-[#c9a24b] text-[#c9a24b]" />
                {product.rating.toFixed(1)}
                <span className="text-[#62656d] font-normal">({product.review_count} reviews)</span>
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  product.stock > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock"}
              </span>
            </div>

            <div className="flex items-baseline gap-3 pb-6 mb-6 border-b border-[#e5e5e7]">
              <span className="text-4xl font-bold text-[#08080a] tracking-tight">
                {formatINR(product.price)}
              </span>
              {product.original_price > product.price && (
                <>
                  <span className="text-lg text-[#8e8e93] line-through">
                    {formatINR(product.original_price)}
                  </span>
                  <span className="text-sm font-semibold text-[#a6802e]">
                    You save {formatINR(product.original_price - product.price)}
                  </span>
                </>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#464952] leading-relaxed mb-6">
              {product.description}
            </p>

            {/* Features */}
            {product.features.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-8">
                {product.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-xs sm:text-sm text-[#0d0e10]">
                    <span className="h-5 w-5 rounded-full bg-[#fbf6ea] text-[#a6802e] flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </span>
                    {feat}
                  </li>
                ))}
              </ul>
            )}

            {/* Quantity + Actions */}
            <div className="space-y-3 mb-8">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-full border border-[#e5e5e7] bg-[#f5f5f7] px-1">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 hover:text-[#a6802e] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-bold tabular-nums">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="p-2.5 hover:text-[#a6802e] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={() => void addToCart(product, quantity)}
                  disabled={product.stock <= 0}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#08080a] text-white py-3.5 px-6 text-xs font-bold uppercase tracking-[0.12em] hover:bg-[#c9a24b] hover:text-[#08080a] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" /> Add to Cart
                </button>

                <button
                  onClick={() => void toggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  className={`h-12 w-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    isSaved
                      ? "bg-[#08080a] text-[#c9a24b] border-[#08080a]"
                      : "border-[#e5e5e7] text-[#08080a] hover:border-[#08080a]"
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isSaved ? "fill-[#c9a24b]" : ""}`} />
                </button>
              </div>

              <button
                onClick={async () => {
                  await addToCart(product, quantity, false);
                  router.push("/checkout");
                }}
                disabled={product.stock <= 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#08080a] bg-white text-[#08080a] py-3.5 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#08080a] hover:text-[#e0bf72] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Zap className="h-4 w-4" /> Buy Now
              </button>
            </div>

            {/* Warranty & Delivery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-[#f5f5f7] p-5 border border-[#e5e5e7]">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[#c9a24b] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#08080a] uppercase tracking-wider">Warranty</p>
                  <p className="text-xs text-[#62656d] mt-0.5">{product.warranty}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="h-5 w-5 text-[#c9a24b] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#08080a] uppercase tracking-wider">Delivery</p>
                  <p className="text-xs text-[#62656d] mt-0.5">{product.delivery_info}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specifications */}
        <div className="mt-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-[#08080a] mb-6">Technical Specifications</h2>
            <div className="rounded-2xl border border-[#e5e5e7] overflow-hidden">
              <table className="w-full text-sm">
                <tbody>
                  {Object.entries(product.specs).map(([key, val], idx) => (
                    <tr key={key} className={idx % 2 === 0 ? "bg-[#f5f5f7]" : "bg-white"}>
                      <th className="text-left font-semibold text-[#0d0e10] px-5 py-3.5 w-2/5 text-xs uppercase tracking-wider">
                        {key}
                      </th>
                      <td className="text-[#464952] px-5 py-3.5">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Reviews */}
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-bold text-[#08080a] mb-6">
              Customer Reviews ({reviews.length})
            </h2>
            <div className="space-y-4 mb-8">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#62656d] rounded-2xl border border-[#e5e5e7] p-6">
                  No reviews yet. Be the first to share feedback on this product.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-[#e5e5e7] p-5 bg-[#f5f5f7]/60">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-[#08080a]">{rev.author_name}</span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-[#c9a24b] text-[#c9a24b]" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[#464952] leading-relaxed">{rev.comment}</p>
                    <p className="text-[11px] text-[#62656d] mt-2">
                      {rev.is_demo ? "Sample Demo Review" : rev.is_verified ? "Verified Purchase" : "Customer Review"}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="rounded-2xl border border-[#e5e5e7] p-6 bg-white space-y-4"
            >
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#08080a]">
                Write a Review
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-xl border border-[#e5e5e7] px-4 py-2.5 text-sm outline-none focus:border-[#c9a24b]"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="rounded-xl border border-[#e5e5e7] px-4 py-2.5 text-sm outline-none focus:border-[#c9a24b]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Star{n > 1 ? "s" : ""}</option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share your experience with this product..."
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-2.5 text-sm outline-none focus:border-[#c9a24b]"
              />
              <button
                type="submit"
                disabled={submittingRev}
                className="rounded-full bg-[#08080a] text-[#e0bf72] px-6 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
              >
                {submittingRev ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {frequentlyBought.length > 0 && (
          <div className="mt-20 pt-14 border-t border-[#e5e5e7]">
            <h2 className="text-2xl font-bold text-[#08080a] mb-8">Frequently Bought Together</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {frequentlyBought.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-20 pt-14 border-t border-[#e5e5e7]">
            <h2 className="text-2xl font-bold text-[#08080a] mb-8">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        {otherRecent.length > 0 && (
          <div className="mt-20 pt-14 border-t border-[#e5e5e7]">
            <h2 className="text-2xl font-bold text-[#08080a] mb-8">Recently Viewed</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {otherRecent.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
