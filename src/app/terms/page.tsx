import { PolicyTemplate } from "@/components/PolicyTemplate";
export const metadata = { title: "Terms & Conditions" };
export default function TermsPage() {
  return (
    <PolicyTemplate
      title="Terms & Conditions"
      updated="December 2026"
      sections={[
        { heading: "1. General", body: "By accessing and ordering from MAHESHWARI ELECTRICALS, you agree to these terms. Product specifications, prices, and availability are subject to change without prior notice." },
        { heading: "2. Pricing & Taxes", body: "All prices shown on this storefront are in Indian Rupees (INR). Replace demo pricing and confirm applicable GST breakdowns before accepting live orders." },
        { heading: "3. Installation & Safety", body: "Electrical products such as wires, circuit breakers, distribution boards, and switches should be installed by a qualified licensed electrician following local electrical safety standards." },
      ]}
    />
  );
}
