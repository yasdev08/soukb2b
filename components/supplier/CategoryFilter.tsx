// components/supplier/CategoryFilter.tsx

import Link from "next/link";
import type { Category } from "@/types";

interface Props {
  categories: Category[];
  selected?: string;
}

export function CategoryFilter({ categories, selected }: Props) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Catégories
      </h3>
      <div className="space-y-1">
        <Link
          href="/fournisseurs"
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition w-full ${
            !selected
              ? "bg-blue-50 text-blue-700 font-medium"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          🗂️ Toutes les catégories
        </Link>
        {categories?.map((cat) => (
          <Link
            key={cat.id}
            href={`/fournisseurs?category=${cat.id}`}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition w-full ${
              selected === cat.id
                ? "bg-blue-50 text-blue-700 font-medium"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.name_fr}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
