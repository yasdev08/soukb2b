// app/dashboard/products/page.tsx

import { createServerClient, requireSupplier } from "@/lib/supabase-server";
import Link from "next/link";
import { formatDZD, STOCK_LABELS } from "@/lib/utils";
import { PLAN_LIMITS } from "@/lib/plan_limits";
import { DeleteProductButton } from "@/components/supplier/DeleteProductButton";
import type { Product } from "@/types";

export default async function ProductsPage() {
  const user = await requireSupplier();
  const supabase = createServerClient();

  const [{ data: products }, { data: supplier }] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(name_fr, icon)")
      .eq("supplier_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("suppliers")
      .select("plan")
      .eq("id", user.id)
      .single(),
  ]);

  const plan = supplier?.plan || "free";
  const limit = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS].products;
  const count = products?.length || 0;
  const atLimit = count >= limit;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mes produits</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {count}/{limit === 999 ? "∞" : limit} produits utilisés
          </p>
        </div>

        {atLimit ? (
          <Link
            href="/dashboard/upgrade"
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition"
          >
            ⬆ Upgrader pour ajouter plus
          </Link>
        ) : (
          <Link
            href="/dashboard/products/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            + Ajouter un produit
          </Link>
        )}
      </div>

      {/* Progress bar */}
      {limit !== 999 && (
        <div className="bg-white rounded-xl border p-4 mb-6">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Produits utilisés</span>
            <span>{count}/{limit}</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                count / limit > 0.8 ? "bg-red-500" : "bg-blue-500"
              }`}
              style={{ width: `${Math.min((count / limit) * 100, 100)}%` }}
            />
          </div>
          {atLimit && (
            <p className="text-xs text-red-600 mt-2">
              Limite atteinte. Passez au plan supérieur pour ajouter plus de produits.
            </p>
          )}
        </div>
      )}

      {/* Product list */}
      {count === 0 ? (
        <div className="bg-white rounded-xl border p-16 text-center">
          <div className="text-4xl mb-4">📦</div>
          <h3 className="font-semibold text-gray-900 mb-2">Aucun produit encore</h3>
          <p className="text-sm text-gray-500 mb-6">
            Ajoutez vos produits pour que les acheteurs puissent les découvrir.
          </p>
          <Link
            href="/dashboard/products/new"
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            Ajouter mon premier produit
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {products?.map((product: Product & { category: any }) => (
            <div
              key={product.id}
              className="bg-white rounded-xl border p-4 flex items-center gap-4 hover:shadow-sm transition"
            >
              {/* Thumbnail */}
              <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                {product.images?.[0] ? (
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">📦</div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-medium text-gray-900 text-sm truncate">{product.name}</h3>
                  {product.category && (
                    <span className="text-xs text-gray-400">
                      {product.category.icon} {product.category.name_fr}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="text-sm font-semibold text-blue-600">
                    {formatDZD(product.unit_price_dzd)}
                  </span>
                  <span className="text-xs text-gray-400">
                    Min. {product.moq} {product.moq_unit}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${STOCK_LABELS[product.stock_status]?.color}`}>
                    {STOCK_LABELS[product.stock_status]?.label}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs text-gray-400 hidden sm:block">
                  👁 {product.view_count}
                </span>
                <Link
                  href={`/dashboard/products/new?edit=${product.id}`}
                  className="text-xs border border-gray-300 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition"
                >
                  Modifier
                </Link>
                <DeleteProductButton productId={product.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
