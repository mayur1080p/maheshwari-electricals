import { PolicyTemplate } from "@/components/PolicyTemplate";
export const metadata = { title: "Shipping Policy" };
export default function ShippingPage() {
  return (
    <PolicyTemplate
      title="Shipping Policy"
      updated="December 2026"
      sections={[
        { heading: "1. Processing Time", body: "Standard in-stock orders are typically processed and packed within 24–48 business hours in protective transit packaging." },
        { heading: "2. Delivery Charges", body: "Orders above the configured free shipping threshold (default ₹2,999) qualify for complimentary delivery. Standard charges apply below that threshold." },
        { heading: "3. Tracking", body: "Customers receive a unique Order ID to track fulfillment milestones via our Order Tracking page." },
      ]}
    />
  );
}
