// types/index.ts — mirrors the Supabase schema

export type UserRole = "seller" | "supplier" | "admin";
export type SupplierPlan = "free" | "basic" | "pro";
export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";
export type InquiryStatus = "pending" | "replied" | "closed";
export type SubscriptionStatus = "active" | "expired" | "cancelled";

export interface Profile {
  id: string;
  email: string;
  phone?: string;
  full_name: string;
  avatar_url?: string;
  role: UserRole;
  wilaya?: string;
  is_verified: boolean;
  created_at: string;
}

export interface Supplier {
  id: string;
  business_name: string;
  rc_number?: string;
  description?: string;
  logo_url?: string;
  cover_url?: string;
  wilaya: string;
  address?: string;
  whatsapp?: string;
  facebook_url?: string;
  min_order_dzd: number;
  delivery_wilayas: string[];
  is_active: boolean;
  verified_badge: boolean;
  plan: SupplierPlan;
  avg_rating: number;
  total_reviews: number;
  product_count?: number; // from view
  owner_name?: string;    // from view
}

export interface Category {
  id: string;
  name_ar: string;
  name_fr: string;
  slug: string;
  parent_id?: string;
  icon?: string;
}

export interface Product {
  id: string;
  supplier_id: string;
  category_id?: string;
  name: string;
  description?: string;
  images: string[];
  unit_price_dzd: number;
  moq: number;
  moq_unit: string;
  stock_status: StockStatus;
  is_active: boolean;
  view_count: number;
  created_at: string;
  // joined
  category?: Category;
  supplier?: Supplier;
}

export interface Inquiry {
  id: string;
  seller_id: string;
  supplier_id: string;
  product_id?: string;
  message: string;
  quantity?: number;
  status: InquiryStatus;
  supplier_reply?: string;
  replied_at?: string;
  created_at: string;
  // joined
  product?: Product;
  supplier?: Supplier;
  seller?: Profile;
}

export interface Review {
  id: string;
  seller_id: string;
  supplier_id: string;
  rating: number;
  comment?: string;
  is_verified_buyer: boolean;
  created_at: string;
  seller?: Profile;
}

// 48 Algerian wilayas
export const WILAYAS = [
  "Adrar", "Chlef", "Laghouat", "Oum El Bouaghi", "Batna", "Béjaïa",
  "Biskra", "Béchar", "Blida", "Bouira", "Tamanrasset", "Tébessa",
  "Tlemcen", "Tiaret", "Tizi Ouzou", "Alger", "Djelfa", "Jijel",
  "Sétif", "Saïda", "Skikda", "Sidi Bel Abbès", "Annaba", "Guelma",
  "Constantine", "Médéa", "Mostaganem", "M'Sila", "Mascara", "Ouargla",
  "Oran", "El Bayadh", "Illizi", "Bordj Bou Arréridj", "Boumerdès",
  "El Tarf", "Tindouf", "Tissemsilt", "El Oued", "Khenchela",
  "Souk Ahras", "Tipaza", "Mila", "Aïn Defla", "Naâma", "Aïn Témouchent",
  "Ghardaïa", "Relizane"
];

export const PLAN_LIMITS: Record<SupplierPlan, { products: number; price_dzd: number; label: string }> = {
  free:  { products: 5,   price_dzd: 0,    label: "Gratuit" },
  basic: { products: 50,  price_dzd: 3000, label: "Basique" },
  pro:   { products: 999, price_dzd: 7000, label: "Pro" },
};
