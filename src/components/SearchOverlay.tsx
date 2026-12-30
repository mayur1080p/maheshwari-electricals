"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock, Search, TrendingUp, X } from "lucide-react";
import { formatINR, type Product } from "@/lib/types";
import { useStore } from "./StoreProvider";

const RECENT_SEARCHES_KEY = "me_recent_searches";

export function SearchOverlay() {
  const router = useRouter();
  const { searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) setRecent(JSON.parse(saved));
    } catch {
      // ignore
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = (await res.json()) as { products: Product[]; popular: string[] };
          setProducts(data.products);
          setPopular(data.popular);
        }
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(handle);
  }, [query, searchOpen]);

  const runSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const nextRecent = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecent(nextRecent);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nextRecent));
    } catch {
      // ignore
    }
    setSearchOpen(false);
    router.push(`/shop?q=${encodeURIComponent(clean)}`);
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-[#08080a]/75 backdrop-blur-md flex items-start justify-center pt-12 sm:pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-white shadow-2xl border border-[#e5e5e7] overflow-hidden"
          >
            {/* Input row */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(query);
              }}
              className="flex items-center gap-3 px-6 py-5 border-b border-[#e5e5e7]"
            >
              <Search className="h-5 w-5 text-[#c9a24b] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search switches, LED downlights, wires, brands, or SKU..."
                className="flex-1 text-base sm:text-lg text-[#0d0e10] placeholder:text-[#8e8e93] outline-none bg-transparent"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs font-medium text-[#62656d] hover:text-[#0d0e10]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 rounded-full hover:bg-[#f5f5f7] text-[#0d0e10]"
                aria-label="Close search"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
              {/* Popular & Recent */}
              <div className="flex flex-wrap gap-6">
                {recent.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> Recent Searches
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {recent.map((term) => (
                        <button
                          key={term}
                          onClick={() => runSearch(term)}
                          className="rounded-full bg-[#f5f5f7] hover:bg-[#08080a] hover:text-white px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-[#c9a24b]" /> Popular Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {popular.map((term) => (
                      <button
                        key={term}
                        onClick={() => runSearch(term)}
                        className="rounded-full border border-[#e5e5e7] hover:border-[#c9a24b] hover:bg-[#fbf6ea] px-3.5 py-1.5 text-xs font-medium text-[#0d0e10] transition-colors cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Matching Products */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d]">
                    {query ? `Matching Products (${products.length})` : "Trending Now"}
                  </p>
                  {query && (
                    <button
                      onClick={() => runSearch(query)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#a6802e] hover:text-[#08080a]"
                    >
                      View all results <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-20 rounded-2xl bg-[#f5f5f7] animate-pulse" />
                    ))}
                  </div>
                ) : products.length === 0 ? (
                  <p className="text-sm text-[#62656d] py-8 text-center">
                    No matching products found for &ldquo;{query}&rdquo;. Try searching by brand, category, or SKU.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/product/${p.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3.5 p-2.5 rounded-2xl border border-[#e5e5e7] hover:border-[#c9a24b] hover:bg-[#f5f5f7]/60 transition-all"
                      >
                        <img
                          src={p.images[0] || "/images/prod-switches.jpg"}
                          alt={p.name}
                          className="h-16 w-16 rounded-xl object-cover bg-[#f5f5f7] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#a6802e]">
                            {p.brand} · {p.sku}
                          </p>
                          <p className="text-sm font-semibold text-[#0d0e10] truncate">{p.name}</p>
                          <p className="text-sm font-bold text-[#08080a]">{formatINR(p.price)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
