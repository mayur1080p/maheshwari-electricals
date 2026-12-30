"use client";

import React, { useState } from "react";
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

export default function ContactPage() {
  const { toast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Product Inquiry");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        toast(data.error || "Could not send message", "error");
        return;
      }
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      toast(data.message || "Message received!", "success");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-[#f5f5f7] min-h-screen">
      <div className="bg-[#08080a] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#e0bf72] mb-3">
            Customer Concierge
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">Contact Us</h1>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Contact Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-3xl bg-white border border-[#e5e5e7] p-6 sm:p-10 space-y-5 shadow-sm"
          >
            <h2 className="text-2xl font-bold text-[#08080a]">Send an Inquiry</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Full name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <input
                type="email"
                required
                placeholder="Email address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                placeholder="Phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              />
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
              >
                <option>Product Inquiry</option>
                <option>Bulk / Contractor Order</option>
                <option>Order Support</option>
                <option>Warranty &amp; Returns</option>
              </select>
            </div>
            <textarea
              required
              rows={5}
              placeholder="How can our team assist you? *"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5e7] px-4 py-3 text-sm outline-none focus:border-[#c9a24b]"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {busy ? "Sending..." : "Send Message"}
            </button>
          </form>

          {/* Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl bg-[#08080a] text-white p-8 space-y-5">
              <h2 className="text-xl font-bold">Business Information</h2>
              <p className="text-xs text-white/50">
                Editable placeholder details — update in Admin → Settings or <code>src/app/contact/page.tsx</code>.
              </p>
              <div className="space-y-4 text-sm text-white/80">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#c9a24b] shrink-0 mt-0.5" />
                  <span>Showroom No. 12, Main Market Road, Your City, State - 000000</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-[#c9a24b] shrink-0" />
                  <span>+91 98000 00000</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#c9a24b] shrink-0" />
                  <span>support@maheshwarielectricals.example</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-[#c9a24b] shrink-0" />
                  <span>Mon – Sat: 9:30 AM – 8:00 PM IST</span>
                </div>
              </div>
              <a
                href="https://wa.me/919800000000?text=Hello%20Maheshwari%20Electricals"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#c9a24b] text-[#08080a] py-3 text-xs font-bold uppercase tracking-wider hover:bg-[#e0bf72] transition-colors"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </div>

            <div className="rounded-3xl bg-white border border-[#e5e5e7] p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#62656d] mb-2">
                Google Maps Location Placeholder
              </p>
              <div className="rounded-2xl bg-[#f5f5f7] h-44 flex items-center justify-center text-xs text-[#62656d] px-6 border border-dashed border-[#c7c7cc]">
                Insert your verified Google Maps embed iframe URL here when publishing your showroom address.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
