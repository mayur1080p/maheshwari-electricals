"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { formatINR, type Address, type Order } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";

function AccountContent() {
  const sp = useSearchParams();
  const { user, authLoading, setUser, refreshAuth, wishlistProducts, toast } = useStore();

  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [tab, setTab] = useState(sp.get("tab") || "profile");

  // Auth form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard data
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [currPass, setCurrPass] = useState("");
  const [nextPass, setNextPass] = useState("");

  // New address form
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrHouse, setAddrHouse] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPin, setAddrPin] = useState("");

  useEffect(() => {
    const t = sp.get("tab");
    if (t) setTab(t);
  }, [sp]);

  useEffect(() => {
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    void fetch("/api/orders")
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d: { orders: Order[] }) => setOrders(d.orders || []));
    void fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d: { addresses: Address[] }) => setAddresses(d.addresses || []));
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error || "Login failed", "error");
        return;
      }
      await refreshAuth();
      toast("Welcome back!", "success");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast(data.error || "Registration failed", "error");
        return;
      }
      await refreshAuth();
      toast("Account created successfully!", "success");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; previewToken?: string; error?: string };
      if (!res.ok) {
        toast(data.error || "Request failed", "error");
        return;
      }
      toast(data.message || "Reset requested", "info");
      if (data.previewToken) {
        setResetToken(data.previewToken);
        setAuthMode("reset");
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken, newPassword }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        toast(data.error || "Reset failed", "error");
        return;
      }
      toast(data.message || "Password reset!", "success");
      setAuthMode("login");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    toast("Signed out successfully", "info");
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: profileName, phone: profilePhone }),
    });
    if (res.ok) {
      await refreshAuth();
      toast("Profile updated", "success");
    } else {
      toast("Could not update profile", "error");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: currPass, newPassword: nextPass }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.ok) {
      setCurrPass("");
      setNextPass("");
      toast("Password changed successfully", "success");
    } else {
      toast(data.error || "Password update failed", "error");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        full_name: profileName,
        phone: profilePhone,
        house_no: addrHouse,
        street: addrStreet,
        city: addrCity,
        state: addrState,
        pincode: addrPin,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast(data.error || "Could not save address", "error");
      return;
    }
    setAddrHouse(""); setAddrStreet(""); setAddrCity(""); setAddrState(""); setAddrPin("");
    const refresh = await fetch("/api/addresses");
    if (refresh.ok) {
      const d = (await refresh.json()) as { addresses: Address[] };
      setAddresses(d.addresses || []);
    }
    toast("Address saved", "success");
  };

  if (authLoading) {
    return <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#62656d]">Loading account...</div>;
  }

  if (!user) {
    return (
      <div className="bg-[#f5f5f7] min-h-screen py-14 sm:py-20 px-4">
        <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#e5e5e7] p-8 shadow-sm">
          <div className="text-center mb-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2">
              Maheshwari Electricals
            </p>
            <h1 className="text-2xl font-bold text-[#08080a]">
              {authMode === "login"
                ? "Sign In to Your Account"
                : authMode === "register"
                ? "Create Customer Account"
                : authMode === "forgot"
                ? "Forgot Password"
                : "Reset Password"}
            </h1>
          </div>

          {authMode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
              >
                {authBusy ? "Signing in..." : "Login"}
              </button>
              <div className="flex items-center justify-between text-xs pt-2">
                <button type="button" onClick={() => setAuthMode("forgot")} className="text-[#62656d] hover:text-[#08080a] cursor-pointer">
                  Forgot password?
                </button>
                <button type="button" onClick={() => setAuthMode("register")} className="font-semibold text-[#a6802e] hover:underline cursor-pointer">
                  Create account
                </button>
              </div>
              <div className="mt-4 rounded-xl bg-[#f5f5f7] p-3 text-[11px] text-[#62656d] space-y-1">
                <p><strong>Demo Customer:</strong> customer@maheshwarielectricals.example / Customer@2026</p>
                <p><strong>Demo Admin:</strong> admin@maheshwarielectricals.example / Admin@Maheshwari2026</p>
              </div>
            </form>
          )}

          {authMode === "register" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 8 characters)"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
              >
                {authBusy ? "Creating..." : "Sign Up"}
              </button>
              <button type="button" onClick={() => setAuthMode("login")} className="w-full text-xs text-[#62656d] hover:text-[#08080a] cursor-pointer">
                Already have an account? Login
              </button>
            </form>
          )}

          {authMode === "forgot" && (
            <form onSubmit={handleForgot} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter registered email"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Send Reset Token
              </button>
              <button type="button" onClick={() => setAuthMode("login")} className="w-full text-xs text-[#62656d] cursor-pointer">
                Back to login
              </button>
            </form>
          )}

          {authMode === "reset" && (
            <form onSubmit={handleReset} className="space-y-4">
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Reset token"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm font-mono outline-none focus:border-[#c9a24b]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min. 8 characters)"
                className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "profile", label: "My Profile", icon: UserIcon },
    { id: "orders", label: "My Orders", icon: Package },
    { id: "wishlist", label: "My Wishlist", icon: Heart },
    { id: "addresses", label: "Saved Addresses", icon: MapPin },
    { id: "password", label: "Change Password", icon: KeyRound },
  ];

  return (
    <div className="bg-[#f5f5f7] min-h-screen py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-1">
              Customer Dashboard
            </p>
            <h1 className="text-3xl font-bold text-[#08080a]">Welcome, {user.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-full bg-[#c9a24b] text-[#08080a] px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                <ShieldCheck className="h-4 w-4" /> Open Admin Dashboard
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-[#e5e5e7] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:border-[#08080a] cursor-pointer"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3">
            <div className="rounded-2xl bg-white border border-[#e5e5e7] p-3 space-y-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      tab === t.id
                        ? "bg-[#08080a] text-[#e0bf72]"
                        : "text-[#464952] hover:bg-[#f5f5f7]"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {t.label}
                  </button>
                );
              })}
              <Link
                href="/track-order"
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[#464952] hover:bg-[#f5f5f7]"
              >
                <Package className="h-4 w-4" /> Track Order
              </Link>
            </div>
          </aside>

          <div className="lg:col-span-9">
            <div className="rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-8 shadow-sm">
              {tab === "profile" && (
                <form onSubmit={handleProfileSave} className="max-w-lg space-y-4">
                  <h2 className="text-xl font-bold text-[#08080a] mb-2">Profile Details</h2>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#62656d]">Full Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#62656d]">Email</label>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="mt-1 w-full rounded-xl border border-[#e5e5e7] bg-[#f5f5f7] px-4 py-3 text-sm text-[#62656d]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#62656d]">Phone</label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-[#08080a] text-[#e0bf72] px-7 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Save Changes
                  </button>
                </form>
              )}

              {tab === "orders" && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-[#08080a]">Order History ({orders.length})</h2>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#62656d] py-6">You have not placed any orders yet.</p>
                  ) : (
                    orders.map((o) => (
                      <div key={o.id} className="rounded-2xl border border-[#e5e5e7] p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-bold text-[#08080a]">{o.id}</p>
                            <p className="text-xs text-[#62656d]">
                              {new Date(o.created_at).toLocaleDateString("en-IN")} · {o.items.length} item(s)
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="rounded-full bg-[#fbf6ea] text-[#a6802e] px-3 py-1 text-[11px] font-bold uppercase">
                              {o.status}
                            </span>
                            <span className="text-base font-bold">{formatINR(o.total)}</span>
                          </div>
                        </div>
                        <Link
                          href={`/track-order?orderId=${encodeURIComponent(o.id)}`}
                          className="inline-block text-xs font-semibold text-[#a6802e] hover:underline"
                        >
                          Track Shipment →
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === "wishlist" && (
                <div>
                  <h2 className="text-xl font-bold text-[#08080a] mb-6">
                    My Wishlist ({wishlistProducts.length})
                  </h2>
                  {wishlistProducts.length === 0 ? (
                    <p className="text-sm text-[#62656d]">No saved items yet. Tap the heart icon on any product to save it.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {wishlistProducts.map((p) => (
                        <ProductCard key={p.id} product={p} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === "addresses" && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-[#08080a]">Saved Addresses</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {addresses.map((a) => (
                      <div key={a.id} className="rounded-2xl border border-[#e5e5e7] p-4 flex justify-between gap-3">
                        <div className="text-sm">
                          <p className="font-bold text-[#08080a]">{a.label}</p>
                          <p className="text-[#464952]">{a.house_no}, {a.street}</p>
                          <p className="text-[#62656d]">{a.city}, {a.state} - {a.pincode}</p>
                        </div>
                        <button
                          onClick={async () => {
                            await fetch(`/api/addresses?id=${a.id}`, { method: "DELETE" });
                            setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                          }}
                          className="text-[#8e8e93] hover:text-red-600 h-fit cursor-pointer"
                          aria-label="Delete address"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddAddress} className="rounded-2xl bg-[#f5f5f7] p-5 space-y-3 border border-[#e5e5e7]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#08080a]">Add New Address</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input type="text" placeholder="Label (Home/Office)" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                      <input type="text" required placeholder="House / Flat No." value={addrHouse} onChange={(e) => setAddrHouse(e.target.value)} className="rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                      <input type="text" required maxLength={6} placeholder="6-digit PIN" value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ""))} className="rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                    </div>
                    <input type="text" required placeholder="Street / Area" value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} className="w-full rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input type="text" required placeholder="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                      <input type="text" required placeholder="State" value={addrState} onChange={(e) => setAddrState(e.target.value)} className="rounded-xl border border-[#e5e5e7] bg-white px-3 py-2 text-sm" />
                    </div>
                    <button type="submit" className="rounded-full bg-[#08080a] text-[#e0bf72] px-6 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer">
                      Save Address
                    </button>
                  </form>
                </div>
              )}

              {tab === "password" && (
                <form onSubmit={handlePasswordChange} className="max-w-md space-y-4">
                  <h2 className="text-xl font-bold text-[#08080a]">Change Password</h2>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    placeholder="Current password"
                    className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                    placeholder="New password (min. 8 characters)"
                    className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#08080a] text-[#e0bf72] px-7 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f5f7] animate-pulse" />}>
      <AccountContent />
    </Suspense>
  );
}
