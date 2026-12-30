import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Navbar } from "@/components/Navbar";
import { SearchOverlay } from "@/components/SearchOverlay";
import { CartDrawer } from "@/components/CartDrawer";
import { QuickViewModal } from "@/components/QuickViewModal";
import { Footer } from "@/components/Footer";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MAHESHWARI ELECTRICALS — Premium Electrical Products & Lighting",
    template: "%s | MAHESHWARI ELECTRICALS",
  },
  description:
    "Discover precision modular switchgear, architectural LED lighting, pure copper wires, BLDC fans, distribution boards, and home automation at Maheshwari Electricals.",
  openGraph: {
    title: "MAHESHWARI ELECTRICALS — Powering Your World With Quality",
    description:
      "Premium electrical products engineered for performance, safety, and architectural elegance.",
    type: "website",
    locale: "en_IN",
    siteName: "MAHESHWARI ELECTRICALS",
  },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "MAHESHWARI ELECTRICALS",
  description:
    "Premium electrical products including wires & cables, LED lights, modular switches, BLDC fans, circuit breakers, and home automation.",
  url: "https://maheshwarielectricals.example",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+91-98000-00000",
    contactType: "customer service",
    areaServed: "IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${playfair.variable}`}>
      <body className="antialiased min-h-screen flex flex-col bg-white text-[#0d0e10]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <StoreProvider>
          <Navbar />
          <SearchOverlay />
          <CartDrawer />
          <QuickViewModal />
          <main className="flex-1">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
