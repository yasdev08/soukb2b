// app/suppliers/[id]/page.tsx — Supplier public profile
import { createServerClient } from "@/lib/supabase-server";
import { notFound } from "next/navigation";
import { formatDZD, STOCK_LABELS, timeAgo } from "@/lib/utils";
import { InquiryForm } from "@/components/supplier/InquiryForm";
import { StarRating } from "@/components/ui/StarRating";
import type { Supplier, Product, Review } from "@/types";

export default async function SupplierPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createServerClient();

  // Fetch supplier
  const { data: supplier } = await supabase
    .from("suppliers_with_profile")
    .select("*")
    .eq("id", params.id)
    .eq("is_active", true)
    .single();

  if (!supplier) notFound();

  // Fetch products
  const { data: products } = await supabase
    .from("products")
    .select("*, category:categories(name_fr, icon)")
    .eq("supplier_id", params.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  // Fetch reviews
  const { data: reviews } = await supabase
    .from("reviews")
    .select("*, seller:profiles(full_name, avatar_url)")
    .eq("supplier_id", params.id)
    .order("created_at", { ascending: false })
    .limit(10);

  // Get current user (for inquiry form)
  const { data: { session } } = await supabase.auth.getSession();

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="bg-white rounded-xl border overflow-hidden mb-6">
        {/* Cover */}
        <div
          className="h-36 bg-gradient-to-r from-blue-500 to-blue-700"
          style={supplier.cover_url ? { backgroundImage: `url(${supplier.cover_url})`, backgroundSize: "cover" } : {}}
        />
        <div className="px-6 pb-6">
          <div className="flex items-end gap-4 -mt-10 mb-4">
            <div className="w-20 h-20 rounded-xl border-4 border-white bg-gray-100 overflow-hidden shadow">
              {supplier.logo_url ? (
                <img src={supplier.logo_url} alt={supplier.business_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl bg-blue-50">
                  🏭
                </div>
              )}
            </div>
            <div className="pb-1 flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl font-bold text-gray-900">{supplier.business_name}</h1>
                {supplier.verified_badge && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                    ✅ Vérifié
                  </span>
                )}
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                  📍 {supplier.wilaya}
                </span>
              </div>
              <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                <StarRating rating={supplier.avg_rating} />
                <span>({supplier.total_reviews} avis)</span>
                <span>·</span>
                <span>{supplier.product_count} produits</span>
                {supplier.min_order_dzd > 0 && (
                  <>
                    <span>·</span>
                    <span>Min. {formatDZD(supplier.min_order_dzd)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {supplier.description && (
            <p className="text-gray-600 text-sm">{supplier.description}</p>
          )}

          <div className="flex gap-3 mt-4 flex-wrap">
            {supplier.whatsapp && (
              <a
                href={`https://wa.me/${supplier.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-600 transition"
              >
                💬 WhatsApp
              </a>
            )}
            {supplier.facebook_url && (
              <a
                href={supplier.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
              >
                📘 Facebook
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Catalogue produits ({products?.length || 0})
          </h2>

          {products?.length === 0 ? (
            <div className="bg-white rounded-xl border p-10 text-center text-gray-400">
              Aucun produit listé pour l'instant.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products?.map((product: Product & { category: any }) => (
                <div key={product.id} className="bg-white rounded-xl border overflow-hidden hover:shadow-md transition">
                  {product.images[0] && (
                    <div className="h-44 overflow-hidden bg-gray-100">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    {product.category && (
                      <div className="text-xs text-gray-400 mb-1">
                        {product.category.icon} {product.category.name_fr}
                      </div>
                    )}
                    <h3 className="font-medium text-gray-900 text-sm">{product.name}</h3>
                    <div className="flex items-center justify-between mt-2">
                      <div>
                        <span className="text-blue-600 font-semibold">{formatDZD(product.unit_price_dzd)}</span>
                        <span className="text-xs text-gray-400"> / {product.moq_unit}</span>
                      </div>
                      <span className="text-xs text-gray-400">
                        Min. {product.moq} {product.moq_unit}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STOCK_LABELS[product.stock_status]?.color}`}>
                        {STOCK_LABELS[product.stock_status]?.label}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Reviews */}
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Avis ({supplier.total_reviews})
            </h2>
            {reviews?.length === 0 ? (
              <div className="bg-white rounded-xl border p-8 text-center text-gray-400 text-sm">
                Aucun avis pour l'instant.
              </div>
            ) : (
              <div className="space-y-3">
                {reviews?.map((review: Review & { seller: any }) => (
                  <div key={review.id} className="bg-white rounded-xl border p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm">
                        {review.seller?.full_name?.[0] || "?"}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{review.seller?.full_name}</div>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <span className="ml-auto text-xs text-gray-400">{timeAgo(review.created_at)}</span>
                    </div>
                    {review.comment && <p className="text-sm text-gray-600">{review.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Inquiry form sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-6">
            <InquiryForm
              supplier={supplier as Supplier}
              products={products as Product[]}
              isLoggedIn={!!session}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
