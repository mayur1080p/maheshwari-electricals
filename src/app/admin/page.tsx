"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  LayoutDashboard,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Settings,
  ShoppingCart,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { formatINR, type Banner, type Category, type Coupon, type Order, type Product } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";
import { BrandLogo } from "@/components/Navbar";

interface OverviewData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    completedOrders: number;
    lowStockCount: number;
    subscriberCount: number;
    openMessages: number;
  };
  lowStockProducts: { id: number; sku: string; name: string; stock: number; price: number }[];
  recentOrders: { id: string; customer_name: string; total: number; status: string; created_at: string }[];
  categoryStats: { name: string; products: number; stock: number }[];
  dailyRevenue: { date: string; orders: number; revenue: number }[];
}

interface ManageData {
  customers: { id: number; name: string; email: string; phone: string; role: string; order_count: number; total_spent: number; created_at: string }[];
  coupons: Coupon[];
  reviews: { id: number; product_name: string; author_name: string; rating: number; comment: string; is_approved: number; is_demo: number }[];
  messages: { id: number; name: string; email: string; subject: string; message: string; status: string; created_at: string }[];
  subscribers: { id: number; email: string; created_at: string }[];
  settings: Record<string, string>;
  banners: Banner[];
}

const EMPTY_PRODUCT = {
  id: 0,
  sku: "",
  name: "",
  brand: "Maheshwari Atelier",
  category_slug: "switches-sockets",
  short_description: "",
  description: "",
  price: 1990,
  original_price: 2490,
  stock: 20,
  warranty: "2 Years Manufacturer Warranty",
  imagesText: "/images/prod-switches.jpg",
  is_featured: false,
  is_best_seller: false,
  is_new_arrival: true,
  is_trending: false,
  is_special_offer: false,
};

export default function AdminDashboardPage() {
  const { user, authLoading, toast } = useStore();
  const [tab, setTab] = useState<"overview" | "products" | "orders" | "customers" | "coupons" | "reviews" | "settings">("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [manage, setManage] = useState<ManageData | null>(null);
  const [loading, setLoading] = useState(true);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [prodForm, setProdForm] = useState(EMPTY_PRODUCT);

  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "fixed">("percent");
  const [couponValue, setCouponValue] = useState(10);
  const [couponMin, setCouponMin] = useState(1000);

  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, pRes, oRes, cRes, mRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/products"),
        fetch("/api/admin/orders"),
        fetch("/api/categories"),
        fetch("/api/admin/manage"),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (pRes.ok) {
        const pd = (await pRes.json()) as { products: Product[] };
        setProducts(pd.products || []);
      }
      if (oRes.ok) {
        const od = (await oRes.json()) as { orders: Order[] };
        setOrders(od.orders || []);
      }
      if (cRes.ok) {
        const cd = (await cRes.json()) as { categories: Category[] };
        setCategories(cd.categories || []);
      }
      if (mRes.ok) {
        const md = (await mRes.json()) as ManageData;
        setManage(md);
        setSettingsForm(md.settings || {});
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, loadAll]);

  const exportCsv = () => {
    const headers = ["Order ID", "Customer", "Email", "Status", "Payment Status", "Method", "Total INR", "Date"];
    const rows = orders.map((o) => [
      o.id,
      `"${o.customer_name}"`,
      o.customer_email,
      o.status,
      o.payment_status,
      o.payment_method,
      o.total,
      o.created_at,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maheshwari-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = prodForm.id > 0;
    const payload = {
      ...prodForm,
      images: prodForm.imagesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await fetch("/api/admin/products", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast(data.error || "Could not save product", "error");
      return;
    }
    setProductModalOpen(false);
    setProdForm(EMPTY_PRODUCT);
    toast(isEdit ? "Product updated" : "Product added", "success");
    await loadAll();
  };

  const deleteProduct = async (id: number) => {
    const res = await fetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Product deleted", "info");
      await loadAll();
    }
  };

  const updateOrderStatus = async (id: string, status: string, payment_status?: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, payment_status }),
    });
    if (res.ok) {
      toast(`Order ${id} updated`, "success");
      await loadAll();
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#08080a] text-white flex items-center justify-center text-sm">
        Loading Admin Console...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#08080a] text-white flex flex-col items-center justify-center p-6 text-center">
        <BrandLogo dark />
        <h1 className="text-2xl font-bold mt-8 mb-2">Restricted Admin Console</h1>
        <p className="text-sm text-white/60 max-w-md mb-6">
          This area is protected for authorized administrators only. Please sign in with an administrator account to access inventory, orders, and analytics.
        </p>
        <div className="flex gap-3">
          <Link
            href="/account"
            className="rounded-full bg-[#c9a24b] text-[#08080a] px-7 py-3 text-xs font-bold uppercase tracking-wider"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/20 px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-white/10"
          >
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
    { id: "products" as const, label: `Products (${products.length})`, icon: Package },
    { id: "orders" as const, label: `Orders (${orders.length})`, icon: ShoppingCart },
    { id: "customers" as const, label: "Customers", icon: Users },
    { id: "coupons" as const, label: "Coupons", icon: Tag },
    { id: "reviews" as const, label: "Reviews & Inbox", icon: MessageSquare },
    { id: "settings" as const, label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#08080a] text-white p-6 flex flex-col justify-between shrink-0">
        <div>
          <BrandLogo dark />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/40 mt-6 mb-3 px-2">
            Admin Console
          </p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                    tab === item.id
                      ? "bg-[#c9a24b] text-[#08080a]"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="hidden lg:block pt-6 mt-6 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white">{user.name}</p>
            <p className="text-white/50 truncate">{user.email}</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-[#e0bf72] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> View Live Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#08080a] capitalize">
              {tab === "overview" ? "Executive Overview" : tab}
            </h1>
            <p className="text-xs text-[#62656d] mt-0.5">
              Maheshwari Electricals · Live SQLite Store Management
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-full border border-[#e5e5e7] bg-white px-4 py-2 text-xs font-semibold hover:border-[#08080a] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Sales CSV
            </button>
            <button
              onClick={() => {
                setProdForm(EMPTY_PRODUCT);
                setProductModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#08080a] text-[#e0bf72] px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </button>
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {[
                { label: "Total Revenue", val: formatINR(overview.kpis.totalRevenue) },
                { label: "Total Orders", val: overview.kpis.totalOrders },
                { label: "Total Products", val: overview.kpis.totalProducts },
                { label: "Customers", val: overview.kpis.totalCustomers },
                { label: "Pending Orders", val: overview.kpis.pendingOrders },
                { label: "Completed Orders", val: overview.kpis.completedOrders },
                { label: "Low Stock Items", val: overview.kpis.lowStockCount },
                { label: "Newsletter Subs", val: overview.kpis.subscriberCount },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl bg-white border border-[#e5e5e7] p-5 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#62656d]">
                    {kpi.label}
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-[#08080a] mt-2 tabular-nums">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-[#e5e5e7] p-6 shadow-sm">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#08080a] mb-5">
                  Revenue Trend
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.dailyRevenue}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e7" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => formatINR(Number(v))} />
                      <Bar dataKey="revenue" fill="#c9a24b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#e5e5e7] p-6 shadow-sm">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#08080a] mb-5">
                  Inventory Units by Category
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.categoryStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e7" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={55} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="stock" fill="#08080a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Low stock */}
            <div className="rounded-2xl bg-white border border-[#e5e5e7] p-6 shadow-sm">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#08080a] mb-4 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Low Stock Alerts (≤ 10 units)
              </h2>
              {overview.lowStockProducts.length === 0 ? (
                <p className="text-sm text-[#62656d]">All inventory items are well stocked.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {overview.lowStockProducts.map((p) => (
                    <div key={p.id} className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs">
                      <p className="font-mono text-amber-800">{p.sku}</p>
                      <p className="font-semibold text-[#08080a] truncate mt-0.5">{p.name}</p>
                      <p className="font-bold text-amber-900 mt-1">{p.stock} left</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === "products" && (
          <div className="rounded-2xl bg-white border border-[#e5e5e7] shadow-sm overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead className="bg-[#f5f5f7] text-[11px] font-semibold uppercase tracking-wider text-[#62656d]">
                <tr>
                  <th className="text-left px-5 py-3.5">Product</th>
                  <th className="text-left px-4 py-3.5">SKU</th>
                  <th className="text-left px-4 py-3.5">Category</th>
                  <th className="text-right px-4 py-3.5">Price</th>
                  <th className="text-right px-4 py-3.5">Stock</th>
                  <th className="text-right px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e7]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#f5f5f7]/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0] || "/images/prod-switches.jpg"}
                          alt={p.name}
                          className="h-11 w-11 rounded-lg object-cover bg-[#f5f5f7]"
                        />
                        <div>
                          <p className="font-semibold text-[#08080a]">{p.name}</p>
                          <p className="text-xs text-[#62656d]">{p.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3.5 text-xs text-[#62656d]">{p.category_name || p.category_slug}</td>
                    <td className="px-4 py-3.5 text-right font-semibold">{formatINR(p.price)}</td>
                    <td className={`px-4 py-3.5 text-right font-bold ${p.stock <= 10 ? "text-amber-700" : "text-emerald-700"}`}>
                      {p.stock}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => {
                            setProdForm({
                              id: p.id,
                              sku: p.sku,
                              name: p.name,
                              brand: p.brand,
                              category_slug: p.category_slug,
                              short_description: p.short_description,
                              description: p.description,
                              price: p.price,
                              original_price: p.original_price,
                              stock: p.stock,
                              warranty: p.warranty,
                              imagesText: p.images.join(", "),
                              is_featured: p.is_featured,
                              is_best_seller: p.is_best_seller,
                              is_new_arrival: p.is_new_arrival,
                              is_trending: p.is_trending,
                              is_special_offer: p.is_special_offer,
                            });
                            setProductModalOpen(true);
                          }}
                          className="p-2 rounded-lg hover:bg-[#f5f5f7] text-[#0d0e10] cursor-pointer"
                          aria-label="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => void deleteProduct(p.id)}
                          className="p-2 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div className="rounded-2xl bg-white border border-[#e5e5e7] shadow-sm overflow-x-auto">
            <table className="w-full text-sm min-w-[820px]">
              <thead className="bg-[#f5f5f7] text-[11px] font-semibold uppercase tracking-wider text-[#62656d]">
                <tr>
                  <th className="text-left px-5 py-3.5">Order ID</th>
                  <th className="text-left px-4 py-3.5">Customer</th>
                  <th className="text-right px-4 py-3.5">Total</th>
                  <th className="text-left px-4 py-3.5">Payment</th>
                  <th className="text-left px-5 py-3.5">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e7]">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-4 font-mono text-xs font-bold">{o.id}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#08080a]">{o.customer_name}</p>
                      <p className="text-xs text-[#62656d]">{o.customer_email}</p>
                    </td>
                    <td className="px-4 py-4 text-right font-bold">{formatINR(o.total)}</td>
                    <td className="px-4 py-4">
                      <select
                        value={o.payment_status}
                        onChange={(e) => void updateOrderStatus(o.id, o.status, e.target.value)}
                        className="rounded-lg border border-[#e5e5e7] px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="pending">pending</option>
                        <option value="paid">paid</option>
                        <option value="failed">failed</option>
                        <option value="refunded">refunded</option>
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={o.status}
                        onChange={(e) => void updateOrderStatus(o.id, e.target.value, o.payment_status)}
                        className="rounded-lg border border-[#e5e5e7] px-2.5 py-1.5 text-xs font-semibold bg-white"
                      >
                        {["Order Placed", "Order Confirmed", "Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && manage && (
          <div className="rounded-2xl bg-white border border-[#e5e5e7] shadow-sm overflow-x-auto">
            <table className="w-full text-sm min-w-[680px]">
              <thead className="bg-[#f5f5f7] text-[11px] font-semibold uppercase tracking-wider text-[#62656d]">
                <tr>
                  <th className="text-left px-5 py-3.5">Name</th>
                  <th className="text-left px-4 py-3.5">Email</th>
                  <th className="text-left px-4 py-3.5">Role</th>
                  <th className="text-right px-4 py-3.5">Orders</th>
                  <th className="text-right px-5 py-3.5">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e7]">
                {manage.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3.5 font-semibold">{c.name}</td>
                    <td className="px-4 py-3.5 text-xs text-[#62656d]">{c.email}</td>
                    <td className="px-4 py-3.5 text-xs uppercase font-bold text-[#a6802e]">{c.role}</td>
                    <td className="px-4 py-3.5 text-right">{c.order_count}</td>
                    <td className="px-5 py-3.5 text-right font-bold">{formatINR(c.total_spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* COUPONS */}
        {tab === "coupons" && manage && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await fetch("/api/admin/manage", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    resource: "coupon",
                    action: "create",
                    data: { code: couponCode, discount_type: couponType, discount_value: couponValue, min_order_value: couponMin },
                  }),
                });
                setCouponCode("");
                toast("Coupon created", "success");
                await loadAll();
              }}
              className="rounded-2xl bg-white border border-[#e5e5e7] p-6 grid grid-cols-1 sm:grid-cols-5 gap-3"
            >
              <input required placeholder="CODE" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} className="rounded-xl border border-[#e5e5e7] px-3 py-2 text-sm uppercase" />
              <select value={couponType} onChange={(e) => setCouponType(e.target.value as "percent" | "fixed")} className="rounded-xl border border-[#e5e5e7] px-3 py-2 text-sm">
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
              <input type="number" required placeholder="Value" value={couponValue} onChange={(e) => setCouponValue(Number(e.target.value))} className="rounded-xl border border-[#e5e5e7] px-3 py-2 text-sm" />
              <input type="number" required placeholder="Min order" value={couponMin} onChange={(e) => setCouponMin(Number(e.target.value))} className="rounded-xl border border-[#e5e5e7] px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-[#08080a] text-[#e0bf72] text-xs font-bold uppercase tracking-wider cursor-pointer">
                Create Coupon
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {manage.coupons.map((c) => (
                <div key={c.id} className="rounded-2xl bg-white border border-[#e5e5e7] p-5 flex items-center justify-between">
                  <div>
                    <p className="font-mono font-bold text-[#08080a]">{c.code}</p>
                    <p className="text-xs text-[#62656d]">
                      {c.discount_type === "percent" ? `${c.discount_value}% off` : `₹${c.discount_value} off`} · Min ₹{c.min_order_value}
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/manage", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ resource: "coupon", action: "delete", data: { id: c.id } }),
                      });
                      await loadAll();
                    }}
                    className="text-red-600 p-1.5 cursor-pointer"
                    aria-label="Delete coupon"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS & MESSAGES */}
        {tab === "reviews" && manage && (
          <div className="space-y-8">
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#08080a]">
                Customer Reviews ({manage.reviews.length})
              </h2>
              {manage.reviews.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white border border-[#e5e5e7] p-5 flex flex-wrap justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <span className="font-bold text-[#08080a]">{r.author_name}</span>
                      <span className="text-[#a6802e] inline-flex items-center gap-0.5"><Star className="h-3 w-3 fill-[#c9a24b]" /> {r.rating}</span>
                      <span className="text-[#62656d]">· {r.product_name}</span>
                    </div>
                    <p className="text-sm text-[#464952]">{r.comment}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/manage", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ resource: "review", action: "delete", data: { id: r.id } }),
                      });
                      await loadAll();
                    }}
                    className="text-xs text-red-600 font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#08080a]">
                Contact Inquiries ({manage.messages.length})
              </h2>
              {manage.messages.length === 0 ? (
                <p className="text-sm text-[#62656d]">No contact messages received yet.</p>
              ) : (
                manage.messages.map((m) => (
                  <div key={m.id} className="rounded-2xl bg-white border border-[#e5e5e7] p-5">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold text-[#08080a]">{m.name} ({m.email})</span>
                      <span className="uppercase text-[#a6802e] font-semibold">{m.status}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#62656d] mb-1">{m.subject}</p>
                    <p className="text-sm text-[#464952]">{m.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch("/api/admin/manage", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resource: "setting", action: "update", data: settingsForm }),
              });
              toast("Settings updated", "success");
            }}
            className="rounded-2xl bg-white border border-[#e5e5e7] p-6 max-w-2xl space-y-4"
          >
            <h2 className="text-lg font-bold text-[#08080a]">Storefront Configuration</h2>
            {[
              ["brand_name", "Brand Name"],
              ["contact_email", "Contact Email"],
              ["contact_phone", "Contact Phone"],
              ["whatsapp_number", "WhatsApp Number (with country code)"],
              ["address", "Business Address"],
              ["business_hours", "Business Hours"],
              ["free_shipping_threshold", "Free Shipping Threshold (INR)"],
              ["standard_shipping_fee", "Standard Shipping Fee (INR)"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1">
                  {label}
                </label>
                <input
                  type="text"
                  value={settingsForm[key] || ""}
                  onChange={(e) => setSettingsForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-full rounded-xl border border-[#e5e5e7] px-4 py-2.5 text-sm outline-none focus:border-[#c9a24b]"
                />
              </div>
            ))}
            <button type="submit" className="rounded-full bg-[#08080a] text-[#e0bf72] px-7 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer">
              Save Settings
            </button>
          </form>
        )}
      </main>

      {/* Product Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProductModalOpen(false)}
        >
          <form
            onSubmit={saveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#e5e5e7]">
              <h2 className="text-xl font-bold text-[#08080a]">
                {prodForm.id > 0 ? "Edit Product" : "Add New Product"}
              </h2>
              <button type="button" onClick={() => setProductModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="SKU (e.g. ME-SW-099)" value={prodForm.sku} onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
              <input required placeholder="Brand" value={prodForm.brand} onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            </div>
            <input required placeholder="Product Name" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select value={prodForm.category_slug} onChange={(e) => setProdForm({ ...prodForm, category_slug: e.target.value })} className="sm:col-span-2 rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm">
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
              <input type="number" required placeholder="Price" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
              <input type="number" required placeholder="MRP" value={prodForm.original_price} onChange={(e) => setProdForm({ ...prodForm, original_price: Number(e.target.value) })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="number" required placeholder="Stock qty" value={prodForm.stock} onChange={(e) => setProdForm({ ...prodForm, stock: Number(e.target.value) })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
              <input placeholder="Warranty info" value={prodForm.warranty} onChange={(e) => setProdForm({ ...prodForm, warranty: e.target.value })} className="rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            </div>
            <input placeholder="Image URLs (comma separated)" value={prodForm.imagesText} onChange={(e) => setProdForm({ ...prodForm, imagesText: e.target.value })} className="w-full rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            <input placeholder="Short summary" value={prodForm.short_description} onChange={(e) => setProdForm({ ...prodForm, short_description: e.target.value })} className="w-full rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            <textarea rows={3} placeholder="Full product description" value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full rounded-xl border border-[#e5e5e7] px-3 py-2.5 text-sm" />
            <div className="flex flex-wrap gap-4 text-xs">
              {[
                ["is_featured", "Featured"],
                ["is_best_seller", "Best Seller"],
                ["is_new_arrival", "New Arrival"],
                ["is_trending", "Trending"],
                ["is_special_offer", "Special Offer"],
              ].map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm[k as keyof typeof prodForm])}
                    onChange={(e) => setProdForm({ ...prodForm, [k]: e.target.checked })}
                    className="accent-[#08080a]"
                  />
                  {lbl}
                </label>
              ))}
            </div>
            <button type="submit" className="w-full rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 text-xs font-bold uppercase tracking-wider cursor-pointer">
              {prodForm.id > 0 ? "Save Changes" : "Create Product"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
