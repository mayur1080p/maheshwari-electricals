"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Headphones,
  Lock,
  ShieldCheck,
  Star,
  Tag,
  Truck,
} from "lucide-react";
import type { Banner, Category, Product, Review } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

interface HomeClientProps {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  banner: Banner | null;
}

const WHY_US = [
  {
    icon: ShieldCheck,
    title: "100% Genuine Products",
    desc: "Sourced with strict quality standards for residential, commercial, and architectural installations.",
  },
  {
    icon: Award,
    title: "Trusted Quality",
    desc: "Every circuit breaker, luminaire, and copper coil is chosen for longevity and thermal safety.",
  },
  {
    icon: Tag,
    title: "Competitive Pricing",
    desc: "Transparent MRP, curated seasonal offers, and volume-friendly pricing without compromise.",
  },
  {
    icon: Lock,
    title: "Secure Payments",
    desc: "Protected server-verified checkout architecture supporting UPI, cards, net banking, and COD.",
  },
  {
    icon: Truck,
    title: "Fast Delivery",
    desc: "Protective transit packaging and tracked dispatch directly to your home or project site.",
  },
  {
    icon: Headphones,
    title: "Customer Support",
    desc: "Dedicated technical assistance for specifications, orders, and post-purchase warranty guidance.",
  },
];

function ProductSection({
  id,
  eyebrow,
  title,
  href,
  items,
  muted = false,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  href: string;
  items: Product[];
  muted?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section id={id} className={`py-20 sm:py-24 ${muted ? "bg-[#f5f5f7]" : "bg-white"}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
              {eyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a]">
              {title}
            </h2>
          </div>
          <Link
            href={href}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#08080a] hover:text-[#a6802e] transition-colors"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeClient({ categories, products, reviews, banner }: HomeClientProps) {
  const { toast } = useStore();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const bestSellers = products.filter((p) => p.is_best_seller);
  const newArrivals = products.filter((p) => p.is_new_arrival);
  const trending = products.filter((p) => p.is_trending);
  const specialOffers = products.filter((p) => p.is_special_offer);
  const recommended = products.slice(0, 4);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        toast(data.error || "Subscription failed", "error");
        return;
      }
      setSubscribed(true);
      setEmail("");
      toast(data.message || "Subscribed!", "success");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* C. Hero Section */}
      <section className="relative bg-[#08080a] text-white overflow-hidden">
        <img
          src="/images/hero-electrical.jpg"
          alt="Luxury architectural electrical switchgear and brass LED spotlight"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08080a]/95 via-[#08080a]/72 to-[#08080a]/15" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="max-w-2xl"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#e0bf72] mb-5">
              Maheshwari Electricals · Flagship Collection
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.06] text-white mb-6">
              POWERING YOUR WORLD WITH QUALITY
            </h1>
            <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-xl mb-10">
              Discover premium electrical products designed for performance, safety, and reliability.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#c9a24b] text-[#08080a] px-8 py-4 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#e0bf72] transition-all shadow-lg"
              >
                Explore Products <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?flag=best_seller"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 backdrop-blur-sm text-white px-8 py-4 text-xs font-bold uppercase tracking-[0.14em] hover:bg-white hover:text-[#08080a] transition-all"
              >
                Shop Now
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Subtle Trust Ribbon */}
      <div className="bg-[#121316] border-y border-white/10 text-white/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-xs tracking-wider uppercase">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#c9a24b]" /> Quality Assured
          </div>
          <div className="flex items-center justify-center gap-2">
            <Truck className="h-4 w-4 text-[#c9a24b]" /> Free Delivery Above ₹2,999
          </div>
          <div className="flex items-center justify-center gap-2">
            <Lock className="h-4 w-4 text-[#c9a24b]" /> Verified Secure Checkout
          </div>
          <div className="flex items-center justify-center gap-2">
            <Award className="h-4 w-4 text-[#c9a24b]" /> 10 Specialized Categories
          </div>
        </div>
      </div>

      {/* D. Featured Categories */}
      <section id="categories" className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
                Curated Departments
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a]">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#08080a] hover:text-[#a6802e]"
            >
              All Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {categories.map((cat, idx) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.24) }}
              >
                <Link
                  href={`/shop?category=${cat.slug}`}
                  className="group block rounded-2xl overflow-hidden bg-[#f5f5f7] border border-[#e5e5e7] hover:border-[#c9a24b] transition-all duration-300 hover:shadow-lg"
                >
                  <div className="aspect-square overflow-hidden bg-[#121316]">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5 text-center bg-white">
                    <h3 className="text-xs sm:text-[13px] font-semibold text-[#08080a] group-hover:text-[#a6802e] transition-colors line-clamp-1">
                      {cat.name}
                    </h3>
                    <p className="text-[11px] text-[#62656d] mt-0.5">
                      {cat.product_count ?? 0} {cat.product_count === 1 ? "item" : "items"}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* E. Featured Product Collections */}
      <ProductSection
        eyebrow="Most Requested"
        title="Best Sellers"
        href="/shop?flag=best_seller"
        items={bestSellers}
        muted
      />

      <ProductSection
        eyebrow="Latest Releases"
        title="New Arrivals"
        href="/shop?flag=new_arrival"
        items={newArrivals}
      />

      {/* G. Promotional Banner */}
      <section className="relative bg-[#08080a] text-white overflow-hidden">
        <img
          src={banner?.image || "/images/promo-banner.jpg"}
          alt="Luxury architectural living room with recessed LED lighting"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08080a]/92 via-[#08080a]/65 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#e0bf72] mb-4">
              Signature Interiors
            </p>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] mb-5">
              {banner?.title || "UPGRADE YOUR ELECTRICAL EXPERIENCE"}
            </h2>
            <p className="text-base text-white/75 leading-relaxed mb-8">
              {banner?.subtitle ||
                "Architectural switchgear, precision LED luminaires, and intelligent climate control curated for modern interiors."}
            </p>
            <Link
              href={banner?.cta_href || "/shop"}
              className="inline-flex items-center gap-2 rounded-full bg-white text-[#08080a] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#c9a24b] transition-colors"
            >
              {banner?.cta_text || "EXPLORE COLLECTION"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <ProductSection
        eyebrow="In Demand"
        title="Trending Products"
        href="/shop?flag=trending"
        items={trending}
      />

      <ProductSection
        eyebrow="Curated Value"
        title="Special Offers"
        href="/shop?flag=offers"
        items={specialOffers}
        muted
      />

      <ProductSection
        eyebrow="Picked For You"
        title="Recommended Products"
        href="/shop"
        items={recommended}
      />

      {/* F. Why Choose Us */}
      <section className="py-20 sm:py-24 bg-[#08080a] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#c9a24b] mb-3">
              The Maheshwari Standard
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Why Choose Us?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-[#121316] border border-white/10 p-7 hover:border-[#c9a24b]/50 transition-colors"
                >
                  <div className="h-11 w-11 rounded-xl bg-[#c9a24b]/12 border border-[#c9a24b]/30 flex items-center justify-center text-[#e0bf72] mb-5">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-white/60 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* H. Customer Reviews (Clearly Labeled Demo Content) */}
      <section className="py-20 sm:py-24 bg-[#f5f5f7]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
                Feedback Preview
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a]">
                Customer Reviews
              </h2>
            </div>
            <span className="inline-flex items-center rounded-full bg-white border border-[#e5e5e7] px-3.5 py-1.5 text-[11px] font-medium text-[#62656d]">
              Sample Demo Content — Replace with genuine reviews after launch
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {reviews.slice(0, 4).map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-white border border-[#e5e5e7] p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-1 mb-4">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#c9a24b] text-[#c9a24b]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#0d0e10] leading-relaxed mb-6">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-[#e5e5e7]">
                  <div className="h-9 w-9 rounded-full bg-[#08080a] text-[#e0bf72] flex items-center justify-center text-xs font-bold shrink-0">
                    {rev.author_name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#08080a] truncate">
                      {rev.author_name}
                    </p>
                    <p className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {rev.is_demo ? "Demo Verified Format" : rev.is_verified ? "Verified Purchase" : "Customer"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* I. Newsletter Subscription */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#a6802e] mb-3">
            Private Dispatches
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a] mb-4">
            STAY CONNECTED WITH US
          </h2>
          <p className="text-sm sm:text-base text-[#62656d] max-w-xl mx-auto mb-8">
            Subscribe for new architectural lighting releases, exclusive offers, and technical product updates from Maheshwari Electricals.
          </p>
          {subscribed ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-6 py-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> You are subscribed to Maheshwari Electricals updates.
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 rounded-full border border-[#e5e5e7] bg-[#f5f5f7] px-5 py-3.5 text-sm text-[#0d0e10] outline-none focus:border-[#c9a24b] focus:bg-white transition-colors"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? "Joining..." : "Subscribe"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
