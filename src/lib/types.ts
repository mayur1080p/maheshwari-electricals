export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string;
  display_order: number;
  product_count?: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  category_slug: string;
  category_name?: string;
  short_description: string;
  description: string;
  price: number;
  original_price: number;
  discount_percent: number;
  stock: number;
  rating: number;
  review_count: number;
  images: string[];
  specs: Record<string, string>;
  features: string[];
  warranty: string;
  delivery_info: string;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_trending: boolean;
  is_special_offer: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  user_id: number | null;
  author_name: string;
  rating: number;
  comment: string;
  is_verified: boolean;
  is_demo: boolean;
  is_approved: boolean;
  product_name?: string;
  created_at: string;
}

export interface CartItem {
  productId: number;
  quantity: number;
  product?: Product;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  created_at: string;
}

export interface Address {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  house_no: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export type OrderStatus =
  | "Order Placed"
  | "Order Confirmed"
  | "Processing"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export interface OrderItem {
  product_id: number;
  sku: string;
  name: string;
  slug: string;
  brand: string;
  image: string;
  price: number;
  quantity: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address: {
    house_no: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  coupon_code: string | null;
  shipping_fee: number;
  total: number;
  payment_method: "cod" | "razorpay_upi" | "razorpay_card" | "razorpay_netbanking";
  payment_status: "pending" | "paid" | "failed" | "refunded";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  status: OrderStatus;
  status_history: StatusHistoryEntry[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_value: number;
  max_discount: number | null;
  is_active: boolean;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  cta_text: string;
  cta_href: string;
  image: string;
  is_active: boolean;
  display_order: number;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const ORDER_STEPS: OrderStatus[] = [
  "Order Placed",
  "Order Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];
