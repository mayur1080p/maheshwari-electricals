import { PolicyTemplate } from "@/components/PolicyTemplate";
export const metadata = { title: "Cancellation Policy" };
export default function CancellationPage() {
  return (
    <PolicyTemplate
      title="Cancellation Policy"
      updated="December 2026"
      sections={[
        { heading: "1. Before Dispatch", body: "Orders may be requested for cancellation prior to shipment by contacting customer support with your Order ID." },
        { heading: "2. After Dispatch", body: "Once an order status reaches Shipped or Out for Delivery, cancellations cannot be processed immediately and follow our Return & Refund Policy." },
      ]}
    />
  );
}
