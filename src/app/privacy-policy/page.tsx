import { PolicyTemplate } from "@/components/PolicyTemplate";
export const metadata = { title: "Privacy Policy" };
export default function PrivacyPage() {
  return (
    <PolicyTemplate
      title="Privacy Policy"
      updated="December 2026"
      sections={[
        { heading: "1. Information We Collect", body: "We collect account information (name, email, phone), delivery addresses, order history, and customer inquiries necessary to fulfill electrical product orders and provide customer support." },
        { heading: "2. How We Use Information", body: "Information is used strictly for order processing, delivery coordination, payment verification through authorized gateways, and optional newsletter communications when subscribed." },
        { heading: "3. Security", body: "Passwords are stored using salted cryptographic hashing. Payment card and UPI details are processed directly by the configured payment provider and are never stored on our servers." },
        { heading: "4. Contact", body: "For privacy requests, update this template with your business privacy officer email (placeholder: support@maheshwarielectricals.example)." },
      ]}
    />
  );
}
