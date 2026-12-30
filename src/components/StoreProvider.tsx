"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CartItem, Product, User } from "@/lib/types";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X } from "lucide-react";

interface Toast {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  razorpayConfigured: boolean;
  refreshAuth: () => Promise<void>;
  setUser: (u: User | null) => void;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;

  wishlistIds: number[];
  wishlistProducts: Product[];
  toggleWishlist: (product: Product) => Promise<void>;

  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;

  recentlyViewed: Product[];
  recordRecentlyViewed: (p: Product) => void;

  toast: (message: string, tone?: Toast["tone"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "me_cart_v1";
const WISH_KEY = "me_wishlist_v1";
const RECENT_KEY = "me_recent_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const persistLocalCart = (items: CartItem[]) => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  };

  const persistLocalWishlist = (items: Product[]) => {
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  };

  const syncUserData = useCallback(async () => {
    try {
      const [cRes, wRes] = await Promise.all([fetch("/api/cart"), fetch("/api/wishlist")]);
      if (cRes.ok) {
        const cData = (await cRes.json()) as { items: CartItem[] };
        if (cData.items.length > 0) {
          setCart(cData.items);
          persistLocalCart(cData.items);
        } else {
          // Push any guest cart items into DB
          const localRaw = localStorage.getItem(CART_KEY);
          if (localRaw) {
            const localItems = JSON.parse(localRaw) as CartItem[];
            if (localItems.length > 0) {
              await fetch("/api/cart", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  items: localItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
                }),
              });
              const mergedRes = await fetch("/api/cart");
              if (mergedRes.ok) {
                const merged = (await mergedRes.json()) as { items: CartItem[] };
                setCart(merged.items);
                persistLocalCart(merged.items);
              }
            }
          }
        }
      }
      if (wRes.ok) {
        const wData = (await wRes.json()) as { items: Product[] };
        setWishlistProducts(wData.items);
        persistLocalWishlist(wData.items);
      }
    } catch {
      // ignore network glitches
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: User | null; razorpayConfigured: boolean };
        setUser(data.user);
        setRazorpayConfigured(Boolean(data.razorpayConfigured));
        if (data.user) {
          await syncUserData();
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }, [syncUserData]);

  useEffect(() => {
    // Hydrate guest storage immediately
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) setCart(JSON.parse(rawCart));
      const rawWish = localStorage.getItem(WISH_KEY);
      if (rawWish) setWishlistProducts(JSON.parse(rawWish));
      const rawRecent = localStorage.getItem(RECENT_KEY);
      if (rawRecent) setRecentlyViewed(JSON.parse(rawRecent));
    } catch {
      // ignore
    }
    void refreshAuth();
  }, [refreshAuth]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1, openDrawer = true) => {
      if (product.stock <= 0) {
        toast("This product is currently out of stock.", "error");
        return;
      }
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        const nextQty = Math.min(product.stock, (existing?.quantity || 0) + quantity);
        const next = existing
          ? prev.map((i) => (i.productId === product.id ? { ...i, quantity: nextQty, product } : i))
          : [...prev, { productId: product.id, quantity: nextQty, product }];
        persistLocalCart(next);
        if (user) {
          void fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: product.id, quantity: nextQty }),
          });
        }
        return next;
      });
      toast(`Added ${product.name} to cart`, "success");
      if (openDrawer) setCartDrawerOpen(true);
    },
    [toast, user]
  );

  const updateCartQuantity = useCallback(
    async (productId: number, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) => {
          const next = prev.filter((i) => i.productId !== productId);
          persistLocalCart(next);
          return next;
        });
        if (user) void fetch(`/api/cart?productId=${productId}`, { method: "DELETE" });
        return;
      }
      setCart((prev) => {
        const next = prev.map((i) => {
          if (i.productId !== productId) return i;
          const max = i.product?.stock ?? 99;
          return { ...i, quantity: Math.min(quantity, Math.max(1, max)) };
        });
        persistLocalCart(next);
        if (user) {
          void fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId, quantity }),
          });
        }
        return next;
      });
    },
    [user]
  );

  const removeFromCart = useCallback(
    async (productId: number) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        persistLocalCart(next);
        return next;
      });
      if (user) void fetch(`/api/cart?productId=${productId}`, { method: "DELETE" });
      toast("Removed item from cart", "info");
    },
    [toast, user]
  );

  const clearCart = useCallback(async () => {
    setCart([]);
    persistLocalCart([]);
    if (user) void fetch("/api/cart", { method: "DELETE" });
  }, [user]);

  const toggleWishlist = useCallback(
    async (product: Product) => {
      const exists = wishlistProducts.some((p) => p.id === product.id);
      const next = exists
        ? wishlistProducts.filter((p) => p.id !== product.id)
        : [product, ...wishlistProducts];
      setWishlistProducts(next);
      persistLocalWishlist(next);
      if (user) {
        void fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        });
      }
      toast(exists ? "Removed from wishlist" : "Saved to wishlist", "info");
    },
    [toast, user, wishlistProducts]
  );

  const recordRecentlyViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const next = [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
  const wishlistIds = wishlistProducts.map((p) => p.id);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        razorpayConfigured,
        refreshAuth,
        setUser,
        cart,
        cartCount,
        cartSubtotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlistIds,
        wishlistProducts,
        toggleWishlist,
        searchOpen,
        setSearchOpen,
        quickViewProduct,
        setQuickViewProduct,
        recentlyViewed,
        recordRecentlyViewed,
        toast,
      }}
    >
      {children}

      {/* Toast stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm shadow-2xl border backdrop-blur-md ${
                t.tone === "error"
                  ? "bg-red-950/95 text-red-50 border-red-800/60"
                  : "bg-[#121316]/95 text-white border-white/10"
              }`}
            >
              {t.tone === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-[#c9a24b] shrink-0" />
              ) : (
                <Info className="h-4 w-4 text-[#c9a24b] shrink-0" />
              )}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-white/60 hover:text-white"
                aria-label="Close notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
