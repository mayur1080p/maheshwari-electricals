"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "./StoreProvider";

const ANNOUNCEMENTS = [
  "Premium Electrical Products — Engineered for Precision & Safety",
  "Quality You Can Trust — 100% Genuine Demo Catalog",
  "Secure Online Shopping — Complimentary Shipping Above ₹2,999",
  "Special Offers Available — Use Code MAHESHWARI10",
];

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/#categories" },
  { label: "New Arrivals", href: "/shop?flag=new_arrival" },
  { label: "Best Sellers", href: "/shop?flag=best_seller" },
  { label: "Offers", href: "/shop?flag=offers" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group shrink-0">
      <span
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
          dark
            ? "bg-[#121316] border-[#c9a24b]/50 text-[#e0bf72]"
            : "bg-[#08080a] border-[#c9a24b]/60 text-[#e0bf72]"
        }`}
      >
        <Zap className="h-4.5 w-4.5 fill-[#c9a24b]/20" strokeWidth={2} />
      </span>
      <div className="flex flex-col leading-none">
        <span
          className={`text-[13px] sm:text-sm font-bold tracking-[0.22em] uppercase ${
            dark ? "text-white" : "text-[#08080a]"
          }`}
        >
          MAHESHWARI
        </span>
        <span className="text-[9px] font-semibold tracking-[0.34em] uppercase text-[#c9a24b] mt-0.5">
          ELECTRICALS
        </span>
      </div>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { cartCount, wishlistIds, setCartDrawerOpen, setSearchOpen, user } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isAdmin = pathname?.startsWith("/admin");
  if (isAdmin) return null;

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-[#08080a] text-[#e0bf72] border-b border-white/10 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 h-9 flex items-center justify-center relative text-[11px] font-medium tracking-[0.12em] uppercase">
          <AnimatePresence mode="wait">
            <motion.p
              key={announcementIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
              className="truncate text-center"
            >
              {ANNOUNCEMENTS[announcementIdx]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* Main Sticky Nav */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-white/92 backdrop-blur-xl border-b border-[#e5e5e7] shadow-[0_8px_30px_-20px_rgba(8,8,10,0.25)]"
            : "bg-white border-b border-[#e5e5e7]"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-full text-[#0d0e10] hover:bg-[#f5f5f7]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BrandLogo />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-7">
            {NAV_LINKS.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname === link.href.split("?")[0];
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`text-[12px] font-medium tracking-[0.06em] uppercase transition-colors relative py-1 whitespace-nowrap ${
                    active ? "text-[#08080a]" : "text-[#62656d] hover:text-[#08080a]"
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#c9a24b]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2.5 rounded-full text-[#0d0e10] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
              aria-label="Search products"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </button>

            <Link
              href="/account"
              className="p-2.5 rounded-full text-[#0d0e10] hover:bg-[#f5f5f7] transition-colors relative"
              aria-label="Account"
              title={user ? user.name : "Sign In / Account"}
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.8} />
              {user && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#c9a24b]" />
              )}
            </Link>

            <Link
              href="/account?tab=wishlist"
              className="hidden sm:inline-flex p-2.5 rounded-full text-[#0d0e10] hover:bg-[#f5f5f7] transition-colors relative"
              aria-label="Wishlist"
            >
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.8} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#08080a] text-[#e0bf72] text-[9px] font-bold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="hidden md:inline-flex items-center gap-1 rounded-full bg-[#08080a] text-[#e0bf72] px-3 py-1.5 text-[10px] font-semibold tracking-wider uppercase hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            <button
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-2 p-2.5 sm:px-3.5 sm:py-2 rounded-full bg-[#08080a] text-white hover:bg-[#c9a24b] hover:text-[#08080a] transition-colors cursor-pointer"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.9} />
              <span className="text-xs font-bold tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 z-[80] w-[82vw] max-w-xs bg-[#08080a] text-white p-6 flex flex-col lg:hidden shadow-2xl"
            >
              <div className="flex items-center justify-between pb-6 border-b border-white/10">
                <BrandLogo dark />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-full text-white/70 hover:text-white"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-1 py-6 flex-1 overflow-y-auto">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="px-3 py-3 rounded-xl text-sm font-medium tracking-wide text-white/85 hover:text-[#e0bf72] hover:bg-white/5 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/track-order"
                  className="px-3 py-3 rounded-xl text-sm font-medium tracking-wide text-white/85 hover:text-[#e0bf72] hover:bg-white/5 transition-colors"
                >
                  Track Order
                </Link>
                <Link
                  href="/account?tab=wishlist"
                  className="px-3 py-3 rounded-xl text-sm font-medium tracking-wide text-white/85 hover:text-[#e0bf72] hover:bg-white/5 transition-colors"
                >
                  Wishlist ({wishlistIds.length})
                </Link>
                {user?.role === "admin" && (
                  <Link
                    href="/admin"
                    className="mt-2 px-3 py-3 rounded-xl text-sm font-semibold tracking-wide bg-[#c9a24b] text-[#08080a]"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </nav>
              <div className="pt-4 border-t border-white/10 text-xs text-white/50">
                MAHESHWARI ELECTRICALS · Precision Electrical Storefront
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
