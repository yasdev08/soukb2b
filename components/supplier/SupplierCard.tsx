// components/supplier/SupplierCard.tsx
import Link from "next/link";
import { formatDZD, PLAN_BADGE } from "@/lib/utils";
/* import { StarRating } from "@/components/ui/StarRating";
 */import type { Supplier } from "@/types";

export function SupplierCard({ supplier }: { supplier: Supplier }) {
  return (
    <Link href={`/suppliers/${supplier.id}`}>
      <div className="bg-white rounded-xl border hover:shadow-md hover:border-blue-200 transition-all cursor-pointer h-full">
        {/* Top section with logo */}
        <div className="p-4 flex items-start gap-3">
          <div className="w-14 h-14 rounded-lg bg-gray-100 overflow-hidden border flex-shrink-0">
            {supplier.logo_url ? (
              <img
                src={supplier.logo_url}
                alt={supplier.business_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl">
                🏭
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-gray-900 text-sm truncate">
                {supplier.business_name}
              </h3>
              {supplier.verified_badge && (
                <span className="text-xs text-blue-600">✅</span>
              )}
            </div>

            <div className="flex items-center gap-1 mt-0.5">
{/*               <StarRating rating={supplier.avg_rating} size="sm" />
 */}              <span className="text-xs text-gray-400">
                ({supplier.total_reviews})
              </span>
            </div>

            <div className="text-xs text-gray-500 mt-1">
              📍 {supplier.wilaya}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="px-4 pb-4 border-t pt-3 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            <span className="font-medium text-gray-700">{supplier.product_count || 0}</span> produits
          </div>

          {supplier.min_order_dzd > 0 && (
            <div className="text-xs text-gray-500">
              Min. <span className="font-medium text-gray-700">{formatDZD(supplier.min_order_dzd)}</span>
            </div>
          )}

          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${PLAN_BADGE[supplier.plan]?.color}`}
          >
            {PLAN_BADGE[supplier.plan]?.label}
          </span>
        </div>
      </div>
    </Link>
  );
}
