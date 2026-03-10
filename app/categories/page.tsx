import Link from "next/link";
import { createServerClient } from "@/lib/supabase-server";
import type { Category } from "@/types";

type CategoryWithCount = Category & { productCount: number };

export default async function CategoriesPage() {
  const supabase = createServerClient();

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .is("parent_id", null)
      .order("sort_order"),
    supabase
      .from("products")
      .select("category_id")
      .eq("is_active", true)
      .not("category_id", "is", null),
  ]);

  const countByCategory = new Map<string, number>();
  for (const product of products || []) {
    const categoryId = product.category_id as string;
    countByCategory.set(categoryId, (countByCategory.get(categoryId) || 0) + 1);
  }

  const items: CategoryWithCount[] = (categories || []).map((category) => ({
    ...(category as Category),
    productCount: countByCategory.get(category.id) || 0,
  }));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Categories</h1>
        <p className="text-sm text-gray-500 mt-1">
          Parcourez les fournisseurs par type de produit.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-xl border p-10 text-center text-gray-500">
          Aucune categorie disponible pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((category) => (
            <Link
              key={category.id}
              href={`/fournisseurs?category=${category.id}`}
              className="bg-white rounded-xl border p-5 hover:shadow-sm transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">{category.name_ar}</p>
                  <h2 className="font-semibold text-gray-900">{category.name_fr}</h2>
                </div>
                <span className="text-2xl">{category.icon || "[]"} </span>
              </div>
              <p className="text-xs text-gray-500 mt-4">
                {category.productCount} produits actifs
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
