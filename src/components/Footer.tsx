"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { BrandLogo } from "./Navbar";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="bg-[#08080a] text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-sm text-white/60 leading-relaxed max-w-xs">
              Curating architectural lighting, precision modular switchgear, copper wiring, and intelligent home electrical systems engineered for lasting performance and safety.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {["Instagram", "LinkedIn", "YouTube"].map((social) => (
                <Link
                  key={social}
                  href="/contact"
                  className="rounded-full border border-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/70 hover:border-[#c9a24b] hover:text-[#e0bf72] transition-colors"
                >
                  {social}
                </Link>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a24b] mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-white/65">
              <li><Link href="/shop" className="hover:text-white transition-colors">Shop All Products</Link></li>
              <li><Link href="/shop?flag=new_arrival" className="hover:text-white transition-colors">New Arrivals</Link></li>
              <li><Link href="/shop?flag=best_seller" className="hover:text-white transition-colors">Best Sellers</Link></li>
              <li><Link href="/shop?flag=offers" className="hover:text-white transition-colors">Special Offers</Link></li>
              <li><Link href="/track-order" className="hover:text-white transition-colors">Track Your Order</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a24b] mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-white/65">
              <li><Link href="/shop?category=wires-cables" className="hover:text-white transition-colors">Wires &amp; Cables</Link></li>
              <li><Link href="/shop?category=led-lights" className="hover:text-white transition-colors">LED Lights</Link></li>
              <li><Link href="/shop?category=switches-sockets" className="hover:text-white transition-colors">Switches &amp; Sockets</Link></li>
              <li><Link href="/shop?category=fans" className="hover:text-white transition-colors">BLDC Fans</Link></li>
              <li><Link href="/shop?category=mcb-circuit-breakers" className="hover:text-white transition-colors">MCB &amp; Circuit Breakers</Link></li>
              <li><Link href="/shop?category=distribution-boards" className="hover:text-white transition-colors">Distribution Boards</Link></li>
              <li><Link href="/shop?category=home-automation" className="hover:text-white transition-colors">Home Automation</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9a24b] mb-4">
              Customer Support
            </h3>
            <ul className="space-y-3 text-sm text-white/65">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#c9a24b] shrink-0 mt-0.5" />
                <span>Showroom No. 12, Main Market Road, Your City, State - 000000 (Placeholder)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#c9a24b] shrink-0" />
                <span>+91 98000 00000</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#c9a24b] shrink-0" />
                <span>support@maheshwarielectricals.example</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#c9a24b] shrink-0" />
                <span>Mon – Sat: 9:30 AM – 8:00 PM IST</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="gold-rule my-10" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} MAHESHWARI ELECTRICALS. All rights reserved. Demo catalog data shown for storefront preview.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link>
            <Link href="/shipping-policy" className="hover:text-white transition-colors">Shipping Policy</Link>
            <Link href="/refund-policy" className="hover:text-white transition-colors">Refund Policy</Link>
            <Link href="/cancellation-policy" className="hover:text-white transition-colors">Cancellation Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
