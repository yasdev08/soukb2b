import type { SupplierPlan } from "@/types";

export const PLAN_LIMITS: Record<
  SupplierPlan,
  { products: number; price_dzd: number; label: string }
> = {
  free: { products: 5, price_dzd: 0, label: "Gratuit" },
  basic: { products: 50, price_dzd: 3000, label: "Basique" },
  pro: { products: 999, price_dzd: 7000, label: "Pro" },
};
