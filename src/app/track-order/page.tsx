"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import { formatINR, ORDER_STEPS, type Order } from "@/lib/types";

function TrackOrderContent() {
  const sp = useSearchParams();
  const [orderId, setOrderId] = useState(sp.get("orderId") || "");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sp.get("orderId")) setOrderId(sp.get("orderId") || "");
  }, [sp]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderId.trim(), contact: contact.trim() }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || "Order not found.");
        return;
      }
      setOrder(data.order);
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = order ? ORDER_STEPS.indexOf(order.status) : -1;

  return (
    <div className="bg-[#f5f5f7] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#a6802e] mb-2">
            Shipment Tracking
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#08080a] mb-3">
            Track Your Order
          </h1>
          <p className="text-sm text-[#62656d] max-w-lg mx-auto">
            Enter your unique Order ID along with your registered email address or phone number to verify and view live fulfillment status.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-8 shadow-sm mb-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                Order ID
              </label>
              <input
                type="text"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="e.g. ME-DEMO-1001"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm font-mono outline-none focus:border-[#c9a24b]"
              />
            </div>
            <div className="md:col-span-5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                Registered Email or Phone
              </label>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or +91..."
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08080a] text-[#e0bf72] py-3 px-4 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
              >
                <Search className="h-4 w-4" />
                {loading ? "..." : "Track"}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-[#62656d] mt-3">
            Demo tracking preview: try Order ID <code>ME-DEMO-1001</code> with email <code>customer@maheshwarielectricals.example</code>.
          </p>
          {error && (
            <p className="mt-4 text-sm text-red-600 font-medium bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              {error}
            </p>
          )}
        </form>

        {order && (
          <div className="rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-10 shadow-sm space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e5e5e7]">
              <div>
                <p className="text-xs font-mono text-[#62656d]">ORDER ID</p>
                <h2 className="text-2xl font-bold text-[#08080a]">{order.id}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
                    order.status === "Cancelled"
                      ? "bg-red-50 text-red-700"
                      : order.status === "Delivered"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-[#fbf6ea] text-[#a6802e]"
                  }`}
                >
                  {order.status === "Cancelled" ? (
                    <XCircle className="h-4 w-4" />
                  ) : order.status === "Delivered" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                  {order.status}
                </span>
              </div>
            </div>

            {/* Visual Progress Timeline */}
            {order.status !== "Cancelled" && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
                {ORDER_STEPS.map((label, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div key={label} className="flex flex-col items-center text-center gap-2">
                      <div
                        className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                          done
                            ? "bg-[#08080a] border-[#c9a24b] text-[#e0bf72]"
                            : "bg-[#f5f5f7] border-[#e5e5e7] text-[#8e8e93]"
                        }`}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                      </div>
                      <span className={`text-[11px] font-semibold leading-tight ${done ? "text-[#08080a]" : "text-[#8e8e93]"}`}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Status History */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#62656d]">
                Status Updates
              </h3>
              <div className="space-y-2.5">
                {order.status_history.map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-4 rounded-xl bg-[#f5f5f7] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#08080a]">{entry.status}</p>
                      <p className="text-[#62656d] mt-0.5">{entry.note}</p>
                    </div>
                    <span className="text-[#62656d] whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Items */}
            <div className="pt-6 border-t border-[#e5e5e7] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#62656d] flex items-center gap-1.5">
                <Package className="h-4 w-4 text-[#c9a24b]" /> Items ({order.items.length})
              </h3>
              {order.items.map((item) => (
                <div key={item.product_id} className="flex items-center gap-4 text-sm">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-14 w-14 rounded-xl object-cover bg-[#f5f5f7]"
                  />
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${item.slug}`} className="font-semibold text-[#08080a] hover:text-[#a6802e]">
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#62656d]">Qty: {item.quantity} · SKU: {item.sku}</p>
                  </div>
                  <span className="font-bold">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between text-base font-bold pt-4 border-t border-[#e5e5e7]">
                <span>Total Amount</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f5f7] animate-pulse" />}>
      <TrackOrderContent />
    </Suspense>
  );
}
