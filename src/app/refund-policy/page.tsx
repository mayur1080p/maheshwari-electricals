import { PolicyTemplate } from "@/components/PolicyTemplate";
export const metadata = { title: "Return & Refund Policy" };
export default function RefundPage() {
  return (
    <PolicyTemplate
      title="Return & Refund Policy"
      updated="December 2026"
      sections={[
        { heading: "1. Eligible Returns", body: "Unused, uninstalled electrical products in original sealed packaging may be requested for return within your defined return window (editable placeholder: 7 days from delivery)." },
        { heading: "2. Inspection & Refunds", body: "Approved returns are inspected upon arrival. Verified refunds are returned to the original payment method within your bank or payment gateway's settlement period." },
        { heading: "3. Non-Returnable Items", body: "Custom-cut cables, installed switchgear, and physically damaged items are generally ineligible unless received defective." },
      ]}
    />
  );
}
