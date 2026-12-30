"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Smartphone,
} from "lucide-react";
import { formatINR, type Address, type Order } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";

function CheckoutContent() {
  const sp = useSearchParams();
  const { cart, cartSubtotal, user, razorpayConfigured, clearCart, toast } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [houseNo, setHouseNo] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [notes, setNotes] = useState("");
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<
    "cod" | "razorpay_upi" | "razorpay_card" | "razorpay_netbanking"
  >("cod");
  const [couponCode, setCouponCode] = useState(sp.get("coupon") || "");
  const [discount, setDiscount] = useState(0);

  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name);
      setEmail((v) => v || user.email);
      setPhone((v) => v || user.phone);
      void fetch("/api/addresses")
        .then((r) => (r.ok ? r.json() : { addresses: [] }))
        .then((d: { addresses: Address[] }) => setSavedAddresses(d.addresses || []));
    }
  }, [user]);

  useEffect(() => {
    if (!couponCode || cartSubtotal <= 0) return;
    void fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
    })
      .then((r) => r.json())
      .then((d: { valid?: boolean; discount?: number }) => {
        if (d.valid && d.discount) setDiscount(d.discount);
      });
  }, [couponCode, cartSubtotal]);

  const netSubtotal = Math.max(0, cartSubtotal - discount);
  const shippingFee = netSubtotal >= 2999 ? 0 : 149;
  const finalTotal = netSubtotal + shippingFee;

  const applySavedAddress = (a: Address) => {
    setName(a.full_name);
    setPhone(a.phone);
    setHouseNo(a.house_no);
    setStreet(a.street);
    setCity(a.city);
    setStateName(a.state);
    setPincode(a.pincode);
    toast(`Selected saved address: ${a.label}`, "info");
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      toast("Your cart is empty.", "error");
      return;
    }
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          address: {
            house_no: houseNo,
            street,
            city,
            state: stateName,
            pincode,
          },
          payment_method: paymentMethod,
          coupon_code: couponCode || null,
          notes,
          items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });

      const data = (await res.json()) as {
        order?: Order;
        razorpay?: { id: string; amount: number; currency: string; keyId: string } | null;
        error?: string;
      };

      if (!res.ok || !data.order) {
        toast(data.error || "Could not place order", "error");
        return;
      }

      if (paymentMethod !== "cod" && data.razorpay) {
        // Real Razorpay Checkout handoff when configured
        const win = window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
        };
        if (win.Razorpay) {
          const rzp = new win.Razorpay({
            key: data.razorpay.keyId,
            amount: data.razorpay.amount,
            currency: data.razorpay.currency,
            name: "MAHESHWARI ELECTRICALS",
            description: `Order ${data.order.id}`,
            order_id: data.razorpay.id,
            prefill: { name, email, contact: phone },
            theme: { color: "#08080a" },
            handler: async (resp: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              const vRes = await fetch("/api/payments/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: data.order!.id, ...resp }),
              });
              const vData = (await vRes.json()) as { order?: Order; error?: string };
              if (!vRes.ok || !vData.order) {
                toast(vData.error || "Payment verification failed.", "error");
                return;
              }
              setConfirmedOrder(vData.order);
              await clearCart();
              setStep(4);
            },
          });
          rzp.open();
          return;
        }
        toast("Order initialized. Razorpay Checkout SDK script not loaded.", "info");
        return;
      }

      // Cash on Delivery confirmed order
      setConfirmedOrder(data.order);
      await clearCart();
      setStep(4);
      toast("Order placed successfully!", "success");
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0 && step !== 4) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-[#08080a] mb-2">Your cart is empty</h1>
        <p className="text-sm text-[#62656d] mb-6">Add products to begin checkout.</p>
        <Link
          href="/shop"
          className="rounded-full bg-[#08080a] text-[#e0bf72] px-7 py-3 text-xs font-bold uppercase tracking-wider"
        >
          Go to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#f5f5f7] min-h-screen py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Progress Steps */}
        <div className="mb-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a6802e] mb-2 text-center">
            Secure Checkout
          </p>
          <div className="flex items-center justify-center gap-2 sm:gap-4 mt-4">
            {[
              { n: 1, label: "Details" },
              { n: 2, label: "Address" },
              { n: 3, label: "Payment" },
              { n: 4, label: "Confirmation" },
            ].map((s, idx) => (
              <React.Fragment key={s.n}>
                <div className="flex items-center gap-2">
                  <span
                    className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      step >= s.n
                        ? "bg-[#08080a] text-[#e0bf72]"
                        : "bg-white border border-[#e5e5e7] text-[#8e8e93]"
                    }`}
                  >
                    {step > s.n ? <CheckCircle2 className="h-4 w-4" /> : s.n}
                  </span>
                  <span
                    className={`hidden sm:inline text-xs font-semibold uppercase tracking-wider ${
                      step >= s.n ? "text-[#08080a]" : "text-[#8e8e93]"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < 3 && <div className="w-8 sm:w-14 h-[1px] bg-[#d4d4d8]" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Step 4 Confirmation */}
        {step === 4 && confirmedOrder ? (
          <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-[#e5e5e7] p-8 sm:p-12 text-center shadow-sm">
            <div className="h-16 w-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a6802e] mb-2">
              Order Confirmed
            </p>
            <h1 className="text-3xl font-bold text-[#08080a] mb-3">
              Thank You, {confirmedOrder.customer_name}
            </h1>
            <p className="text-sm text-[#62656d] mb-6">
              Your order <span className="font-mono font-bold text-[#08080a]">{confirmedOrder.id}</span> has been recorded.
            </p>

            <div className="rounded-2xl bg-[#f5f5f7] border border-[#e5e5e7] p-5 text-left text-sm space-y-2.5 mb-8">
              <div className="flex justify-between">
                <span className="text-[#62656d]">Order ID</span>
                <span className="font-mono font-bold text-[#08080a]">{confirmedOrder.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#62656d]">Payment Status</span>
                <span className="font-semibold uppercase text-xs text-[#a6802e]">
                  {confirmedOrder.payment_status} ({confirmedOrder.payment_method.replace("razorpay_", "").toUpperCase()})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#62656d]">Delivery Address</span>
                <span className="text-right max-w-[60%] text-[#0d0e10]">
                  {confirmedOrder.address.house_no}, {confirmedOrder.address.street}, {confirmedOrder.address.city}, {confirmedOrder.address.state} - {confirmedOrder.address.pincode}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#62656d]">Estimated Dispatch</span>
                <span className="font-medium text-[#0d0e10]">Within 24–48 business hours</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#e5e5e7] text-base font-bold">
                <span>Total Amount</span>
                <span>{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={`/track-order?orderId=${encodeURIComponent(confirmedOrder.id)}`}
                className="rounded-full bg-[#08080a] text-[#e0bf72] px-7 py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a]"
              >
                Track Order
              </Link>
              <Link
                href="/shop"
                className="rounded-full border border-[#e5e5e7] px-7 py-3 text-xs font-bold uppercase tracking-wider text-[#08080a] hover:border-[#08080a]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-8 shadow-sm">
                {step === 1 && (
                  <div className="space-y-5">
                    <h2 className="text-xl font-bold text-[#08080a]">Step 1: Customer Information</h2>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98XXX XXXXX"
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (name.trim().length < 2 || !email.includes("@") || phone.trim().length < 7) {
                          toast("Please complete valid name, email, and phone details.", "error");
                          return;
                        }
                        setStep(2);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
                    >
                      Continue to Address <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <h2 className="text-xl font-bold text-[#08080a]">Step 2: Delivery Address</h2>
                    {savedAddresses.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#62656d]">
                          Saved Addresses
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {savedAddresses.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => applySavedAddress(a)}
                              className="text-left rounded-xl border border-[#e5e5e7] hover:border-[#c9a24b] p-3 text-xs transition-colors cursor-pointer"
                            >
                              <p className="font-bold text-[#08080a]">{a.label}</p>
                              <p className="text-[#62656d] truncate">
                                {a.house_no}, {a.street}, {a.city}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          House / Flat Number *
                        </label>
                        <input
                          type="text"
                          value={houseNo}
                          onChange={(e) => setHouseNo(e.target.value)}
                          placeholder="e.g. 42B"
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          PIN Code *
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                          placeholder="6-digit PIN"
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                        Street / Area *
                      </label>
                      <input
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Street name, locality, landmark"
                        className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          City *
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                          State *
                        </label>
                        <input
                          type="text"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                          className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-1.5">
                        Delivery Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Site contact or gate instructions"
                        className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
                      />
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5e7] px-6 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <button
                        onClick={() => {
                          if (!houseNo || !street || !city || !stateName || !/^\d{6}$/.test(pincode)) {
                            toast("Please complete all address fields including a 6-digit PIN code.", "error");
                            return;
                          }
                          setStep(3);
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
                      >
                        Continue to Payment <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <h2 className="text-xl font-bold text-[#08080a]">Step 3: Payment Method</h2>

                    {!razorpayConfigured && (
                      <div className="flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                        <p>
                          <strong>Online gateway status:</strong> Razorpay keys are not yet configured in <code>.env.local</code>, so live online payment verification is disabled (real payments are never simulated). You can place real orders immediately using <strong>Cash on Delivery</strong>.
                        </p>
                      </div>
                    )}

                    <div className="space-y-3">
                      {[
                        { id: "cod" as const, icon: Banknote, title: "Cash on Delivery (COD)", desc: "Pay securely when your electrical products arrive.", enabled: true },
                        { id: "razorpay_upi" as const, icon: Smartphone, title: "UPI (Razorpay Verified)", desc: "GPay, PhonePe, Paytm, BHIM — verified server-side.", enabled: razorpayConfigured },
                        { id: "razorpay_card" as const, icon: CreditCard, title: "Credit / Debit Card (Razorpay)", desc: "Visa, Mastercard, RuPay — HMAC-SHA256 verified.", enabled: razorpayConfigured },
                        { id: "razorpay_netbanking" as const, icon: Building2, title: "Net Banking (Razorpay)", desc: "All major Indian banks supported via gateway.", enabled: razorpayConfigured },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = paymentMethod === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={!opt.enabled}
                            onClick={() => setPaymentMethod(opt.id)}
                            className={`w-full flex items-center gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                              active
                                ? "border-[#c9a24b] bg-[#fbf6ea]"
                                : "border-[#e5e5e7] bg-white hover:border-[#08080a]"
                            }`}
                          >
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? "bg-[#08080a] text-[#e0bf72]" : "bg-[#f5f5f7] text-[#0d0e10]"
                            }`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-[#08080a]">{opt.title}</p>
                              <p className="text-xs text-[#62656d]">{opt.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 pt-3">
                      <button
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5e7] px-6 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <button
                        onClick={() => void handlePlaceOrder()}
                        disabled={placing}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] py-3.5 px-8 text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#c9a24b] hover:text-[#08080a] disabled:opacity-50 cursor-pointer"
                      >
                        <Lock className="h-4 w-4" />
                        {placing ? "Processing..." : `Place Order · ${formatINR(finalTotal)}`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Summary Sidebar */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-7 space-y-5 shadow-sm">
                <h3 className="text-base font-bold text-[#08080a]">Order Summary</h3>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {cart.map((item) => {
                    const p = item.product;
                    if (!p) return null;
                    return (
                      <div key={item.productId} className="flex items-center gap-3 text-sm">
                        <img
                          src={p.images[0] || "/images/prod-switches.jpg"}
                          alt={p.name}
                          className="h-14 w-14 rounded-xl object-cover bg-[#f5f5f7] border border-[#e5e5e7]"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#0d0e10] truncate">{p.name}</p>
                          <p className="text-xs text-[#62656d]">Qty {item.quantity}</p>
                        </div>
                        <span className="font-bold text-[#08080a] tabular-nums">
                          {formatINR(p.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-2 border-t border-[#e5e5e7]">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="flex-1 rounded-full border border-[#e5e5e7] bg-[#f5f5f7] px-4 py-2 text-xs uppercase outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch("/api/coupons/validate", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
                      });
                      const d = (await res.json()) as { valid?: boolean; discount?: number; error?: string };
                      if (!res.ok || !d.valid) {
                        setDiscount(0);
                        toast(d.error || "Invalid coupon", "error");
                        return;
                      }
                      setDiscount(d.discount || 0);
                      toast("Coupon applied!", "success");
                    }}
                    className="rounded-full bg-[#08080a] text-white px-4 py-2 text-xs font-semibold uppercase cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                <div className="space-y-2 text-sm pt-2 border-t border-[#e5e5e7]">
                  <div className="flex justify-between text-[#62656d]">
                    <span>Subtotal</span>
                    <span className="font-medium text-[#0d0e10]">{formatINR(cartSubtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span className="font-medium">−{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#62656d]">
                    <span>Shipping</span>
                    <span className="font-medium text-[#0d0e10]">
                      {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#08080a] pt-3 border-t border-[#e5e5e7]">
                    <span>Total Payable</span>
                    <span>{formatINR(finalTotal)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f5f5f7] animate-pulse" />}>
      <CheckoutContent />
    </Suspense>
  );
}
