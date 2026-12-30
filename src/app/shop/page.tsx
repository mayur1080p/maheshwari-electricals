"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Grid2X2,
  List,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { formatINR, type Category, type Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToCart } = useStore();

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "all";
  const brand = searchParams.get("brand") || "all";
  const sort = searchParams.get("sort") || "featured";
  const flag = searchParams.get("flag") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const minRating = searchParams.get("minRating") || "";
  const inStock = searchParams.get("inStock") === "true";
  const page = Number(searchParams.get("page") || 1);

  const [localSearch, setLocalSearch] = useState(q);
  useEffect(() => setLocalSearch(q), [q]);

  const updateParam = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === "all" || v === "false") next.delete(k);
        else next.set(k, v);
      }
      if (!("page" in updates)) next.delete("page");
      router.push(`/shop?${next.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  useEffect(() => {
    void fetch("/api/categories")
      .then((r) => r.json())
      .then((d: { categories: Category[]; brands: string[] }) => {
        setCategories(d.categories || []);
        setBrands(d.brands || []);
      });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category !== "all") params.set("category", category);
    if (brand !== "all") params.set("brand", brand);
    if (sort) params.set("sort", sort);
    if (flag) params.set("flag", flag);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (minRating) params.set("minRating", minRating);
    if (inStock) params.set("inStock", "true");
    params.set("page", String(page));
    params.set("limit", "12");

    void fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d: { products: Product[]; total: number; totalPages: number }) => {
        setProducts(d.products || []);
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      })
      .finally(() => setLoading(false));
  }, [q, category, brand, sort, flag, maxPrice, minRating, inStock, page]);

  const clearAll = () => router.push("/shop");

  const activeTitle =
    flag === "best_seller"
      ? "Best Sellers"
      : flag === "new_arrival"
      ? "New Arrivals"
      : flag === "trending"
      ? "Trending Products"
      : flag === "offers"
      ? "Special Offers"
      : category !== "all"
      ? categories.find((c) => c.slug === category)?.name || "Shop Collection"
      : "All Electrical Products";

  const FilterPanel = (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#08080a]">
          Refine Results
        </h3>
        <button
          onClick={clearAll}
          className="text-[11px] font-medium text-[#a6802e] hover:underline cursor-pointer"
        >
          Reset All
        </button>
      </div>

      {/* Categories */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] mb-3">
          Category
        </p>
        <div className="space-y-1.5">
          <button
            onClick={() => updateParam({ category: null, flag: null })}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              category === "all" && !flag
                ? "bg-[#08080a] text-[#e0bf72]"
                : "text-[#0d0e10] hover:bg-[#f5f5f7]"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => updateParam({ category: c.slug, flag: null })}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                category === c.slug
                  ? "bg-[#08080a] text-[#e0bf72]"
                  : "text-[#0d0e10] hover:bg-[#f5f5f7]"
              }`}
            >
              <span className="truncate">{c.name}</span>
              <span className="text-[10px] opacity-60">{c.product_count ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] mb-3">
          Brand
        </p>
        <select
          value={brand}
          onChange={(e) => updateParam({ brand: e.target.value })}
          className="w-full rounded-xl border border-[#e5e5e7] bg-white px-3 py-2.5 text-xs font-medium text-[#0d0e10] outline-none focus:border-[#c9a24b]"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      {/* Price */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] mb-3">
          Maximum Price
        </p>
        <div className="space-y-1.5">
          {[
            { label: "Any Price", val: "" },
            { label: "Under ₹2,000", val: "2000" },
            { label: "Under ₹4,000", val: "4000" },
            { label: "Under ₹7,000", val: "7000" },
          ].map((opt) => (
            <button
              key={opt.label}
              onClick={() => updateParam({ maxPrice: opt.val || null })}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                maxPrice === opt.val
                  ? "bg-[#fbf6ea] text-[#a6802e] font-semibold border border-[#c9a24b]/40"
                  : "text-[#62656d] hover:text-[#08080a]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rating */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d] mb-3">
          Minimum Rating
        </p>
        <div className="flex flex-wrap gap-2">
          {["", "4.5", "4.8"].map((r) => (
            <button
              key={r || "any"}
              onClick={() => updateParam({ minRating: r || null })}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                minRating === r
                  ? "bg-[#08080a] text-[#e0bf72] border-[#08080a]"
                  : "border-[#e5e5e7] text-[#0d0e10] hover:border-[#c9a24b]"
              }`}
            >
              {r ? (
                <>
                  {r}+ <Star className="h-3 w-3 fill-[#c9a24b] text-[#c9a24b]" />
                </>
              ) : (
                "All"
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => updateParam({ inStock: e.target.checked ? "true" : null })}
          className="h-4 w-4 rounded accent-[#08080a]"
        />
        <span className="text-xs font-medium text-[#0d0e10]">In Stock Only</span>
      </label>
    </div>
  );

  return (
    <div className="bg-[#f5f5f7] min-h-screen">
      {/* Header banner */}
      <div className="bg-[#08080a] text-white py-14 sm:py-16 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#c9a24b] mb-2">
            Maheshwari Electricals Catalog
          </p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{activeTitle}</h1>
            <p className="text-xs text-white/60 uppercase tracking-widest">
              {total} {total === 1 ? "Product" : "Products"} Found
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-white rounded-2xl border border-[#e5e5e7] p-4 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam({ q: localSearch.trim() || null });
            }}
            className="flex items-center gap-2.5 flex-1 max-w-md bg-[#f5f5f7] rounded-full px-4 py-2 border border-transparent focus-within:border-[#c9a24b] focus-within:bg-white transition-colors"
          >
            <Search className="h-4 w-4 text-[#62656d] shrink-0" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search by name, brand, or SKU..."
              className="flex-1 bg-transparent text-xs sm:text-sm outline-none text-[#0d0e10]"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch("");
                  updateParam({ q: null });
                }}
                className="text-[#8e8e93] hover:text-[#08080a]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <div className="flex items-center justify-between md:justify-end gap-3">
            <button
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 rounded-full border border-[#e5e5e7] px-4 py-2 text-xs font-semibold text-[#08080a]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>

            <select
              value={sort}
              onChange={(e) => updateParam({ sort: e.target.value })}
              className="rounded-full border border-[#e5e5e7] bg-[#f5f5f7] px-4 py-2 text-xs font-medium text-[#0d0e10] outline-none focus:border-[#c9a24b]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>

            <div className="hidden sm:inline-flex items-center rounded-full border border-[#e5e5e7] p-1 bg-[#f5f5f7]">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === "grid" ? "bg-[#08080a] text-[#e0bf72]" : "text-[#62656d]"
                }`}
                aria-label="Grid view"
              >
                <Grid2X2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === "list" ? "bg-[#08080a] text-[#e0bf72]" : "text-[#62656d]"
                }`}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-2xl bg-white border border-[#e5e5e7] p-6 shadow-sm">
              {FilterPanel}
            </div>
          </aside>

          {/* Results */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-96 rounded-2xl bg-white border border-[#e5e5e7] animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#e5e5e7] p-14 text-center">
                <p className="text-lg font-bold text-[#08080a] mb-2">No matching products found</p>
                <p className="text-sm text-[#62656d] mb-6">
                  Try adjusting your search keywords, category, or price range.
                </p>
                <button
                  onClick={clearAll}
                  className="rounded-full bg-[#08080a] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col sm:flex-row gap-5 rounded-2xl bg-white border border-[#e5e5e7] p-4 hover:shadow-md transition-all"
                  >
                    <Link
                      href={`/product/${p.slug}`}
                      className="sm:w-44 aspect-square rounded-xl bg-[#f5f5f7] overflow-hidden shrink-0"
                    >
                      <img
                        src={p.images[0] || "/images/prod-switches.jpg"}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a6802e]">
                          {p.brand} · {p.sku}
                        </p>
                        <Link
                          href={`/product/${p.slug}`}
                          className="text-lg font-bold text-[#08080a] hover:text-[#a6802e]"
                        >
                          {p.name}
                        </Link>
                        <p className="text-sm text-[#62656d] mt-1.5">{p.short_description}</p>
                        <div className="flex items-center gap-3 mt-3 text-xs">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Star className="h-3.5 w-3.5 fill-[#c9a24b] text-[#c9a24b]" />
                            {p.rating.toFixed(1)}
                          </span>
                          <span className={p.stock > 0 ? "text-emerald-700 font-medium" : "text-red-600"}>
                            {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 mt-4 pt-4 border-t border-[#e5e5e7]">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-bold text-[#08080a]">{formatINR(p.price)}</span>
                          {p.original_price > p.price && (
                            <span className="text-xs text-[#8e8e93] line-through">
                              {formatINR(p.original_price)}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => void addToCart(p, 1)}
                          disabled={p.stock <= 0}
                          className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] disabled:opacity-40 cursor-pointer"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const num = idx + 1;
                  return (
                    <button
                      key={num}
                      onClick={() => updateParam({ page: String(num) })}
                      className={`h-10 w-10 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        page === num
                          ? "bg-[#08080a] text-[#e0bf72]"
                          : "bg-white border border-[#e5e5e7] text-[#0d0e10] hover:border-[#c9a24b]"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm lg:hidden flex justify-end"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[85vw] max-w-sm bg-white h-full overflow-y-auto p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#e5e5e7]">
              <h2 className="text-base font-bold text-[#08080a]">Filters</h2>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f5f7] animate-pulse" />}>
      <ShopContent />
    </Suspense>
  );
}
