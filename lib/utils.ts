// lib/utils.ts

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format DZD currency
export function formatDZD(amount: number): string {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format big numbers: 12500 → "12.5k"
export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toString();
}

// Time ago
export function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "à l'instant";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `il y a ${days}j`;
  return new Date(date).toLocaleDateString("fr-DZ");
}

// Slugify for URLs
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Stock status label
export const STOCK_LABELS: Record<string, { label: string; color: string }> = {
  in_stock:    { label: "En stock",      color: "text-green-600 bg-green-50" },
  low_stock:   { label: "Stock limité",  color: "text-yellow-600 bg-yellow-50" },
  out_of_stock:{ label: "Rupture",       color: "text-red-600 bg-red-50" },
};

// Plan badge
export const PLAN_BADGE: Record<string, { label: string; color: string }> = {
  free:  { label: "Gratuit", color: "text-gray-600 bg-gray-100" },
  basic: { label: "Basique", color: "text-blue-600 bg-blue-50" },
  pro:   { label: "Pro",     color: "text-purple-600 bg-purple-50" },
};
