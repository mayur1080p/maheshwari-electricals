import Link from "next/link";
import { Award, ArrowRight, ShieldCheck, Zap } from "lucide-react";

export const metadata = {
  title: "About Us",
  description: "Learn about Maheshwari Electricals and our commitment to precision, safety, and architectural electrical solutions.",
};

export default function AboutPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#08080a] text-white py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#e0bf72] mb-4">
            Our Story
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
            About Maheshwari Electricals
          </h1>
          <p className="text-base sm:text-lg text-white/75 max-w-2xl mx-auto leading-relaxed">
            Built around precision engineering, architectural lighting, and trusted electrical safety for homes, offices, and industrial spaces.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-20 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <img
            src="/images/promo-banner.jpg"
            alt="Architectural electrical showcase"
            className="rounded-3xl object-cover aspect-[4/3] border border-[#e5e5e7]"
          />
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#08080a]">
              Where Engineering Meets Quiet Luxury
            </h2>
            <p className="text-sm sm:text-base text-[#464952] leading-relaxed">
              This is editable placeholder copy for your business story. Share your founding year, regions served, authorized brand partnerships, and project experience here without inventing unverified credentials.
            </p>
            <p className="text-sm sm:text-base text-[#464952] leading-relaxed">
              At Maheshwari Electricals, every wire coil, circuit breaker, BLDC ceiling fan, and modular glass switch panel is curated to deliver lasting durability and refined aesthetics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: "Safety First", text: "Focused on flame-retardant conductors, surge protection, and reliable DIN-rail switchgear." },
            { icon: Zap, title: "Modern Efficiency", text: "Curated BLDC motors, high-CRI LED optics, and smart dimming interfaces built to save energy." },
            { icon: Award, title: "Service Commitment", text: "Dedicated guidance for homeowners, interior designers, architects, and electrical contractors." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl bg-[#f5f5f7] border border-[#e5e5e7] p-6">
                <Icon className="h-6 w-6 text-[#c9a24b] mb-3" />
                <h3 className="text-base font-bold text-[#08080a] mb-1.5">{item.title}</h3>
                <p className="text-sm text-[#62656d] leading-relaxed">{item.text}</p>
              </div>
            );
          })}
        </div>

        <div className="text-center pt-4">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#08080a] text-[#e0bf72] px-8 py-3.5 text-xs font-bold uppercase tracking-wider hover:bg-[#c9a24b] hover:text-[#08080a]"
          >
            Explore Our Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
