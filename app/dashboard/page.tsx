// app/dashboard/page.tsx — Supplier management dashboard
import { createServerClient, requireSupplier } from "@/lib/supabase-server";
import { formatDZD } from "@/lib/utils";
import Link from "next/link";

export default async function DashboardPage() {
  const user = await requireSupplier();
  const supabase = createServerClient();

  // Fetch supplier profile
  const { data: supplier } = await supabase
    .from("suppliers")
    .select("*")
    .eq("id", user.id)
    .single();

  // Fetch stats
  const [{ count: productCount }, { count: inquiryCount }, { data: recentInquiries }] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }).eq("supplier_id", user.id),
      supabase.from("inquiries").select("*", { count: "exact", head: true }).eq("supplier_id", user.id),
      supabase
        .from("inquiries")
        .select("*, seller:profiles(full_name), product:products(name)")
        .eq("supplier_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Tableau de bord
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {supplier?.business_name || "Mon espace fournisseur"}
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/dashboard/products/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            + Ajouter produit
          </Link>
          <Link
            href="/dashboard/profile"
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition"
          >
            Modifier profil
          </Link>
        </div>
      </div>

      {/* Alert if not active */}
      {!supplier?.is_active && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-yellow-800">
            ⏳ Votre profil est en attente de validation par notre équipe. Vous serez notifié par email une fois approuvé.
          </p>
        </div>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Produits", value: productCount || 0, icon: "📦", href: "/dashboard/products" },
          { label: "Demandes reçues", value: inquiryCount || 0, icon: "💬", href: "/dashboard/inquiries" },
          { label: "Note moyenne", value: supplier?.avg_rating?.toFixed(1) || "—", icon: "⭐", href: null },
          { label: "Avis clients", value: supplier?.total_reviews || 0, icon: "👥", href: null },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border p-4">
            <div className="text-2xl mb-2">{stat.icon}</div>
            <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
            <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
            {stat.href && (
              <Link href={stat.href} className="text-xs text-blue-600 mt-2 block hover:underline">
                Voir tout →
              </Link>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent inquiries */}
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Dernières demandes</h2>
            <Link href="/dashboard/inquiries" className="text-xs text-blue-600 hover:underline">
              Voir tout
            </Link>
          </div>

          {recentInquiries?.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Aucune demande pour l'instant.
            </p>
          ) : (
            <div className="space-y-3">
              {recentInquiries?.map((inq: any) => (
                <div key={inq.id} className="flex items-start gap-3 text-sm border-b pb-3 last:border-0">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0">
                    {inq.seller?.full_name?.[0] || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900">{inq.seller?.full_name}</div>
                    {inq.product && <div className="text-xs text-blue-600">{inq.product.name}</div>}
                    <p className="text-xs text-gray-500 truncate mt-0.5">{inq.message}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                    inq.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                    inq.status === "replied" ? "bg-green-100 text-green-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {inq.status === "pending" ? "En attente" : inq.status === "replied" ? "Répondu" : "Fermé"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Plan info */}
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Mon abonnement</h2>
          <div className={`rounded-lg p-4 mb-4 ${
            supplier?.plan === "pro" ? "bg-purple-50 border border-purple-200" :
            supplier?.plan === "basic" ? "bg-blue-50 border border-blue-200" :
            "bg-gray-50 border border-gray-200"
          }`}>
            <div className="text-lg font-bold text-gray-900 capitalize mb-1">
              Plan {supplier?.plan || "Gratuit"}
            </div>
            <div className="text-sm text-gray-600">
              {supplier?.plan === "free" && `${productCount || 0}/5 produits utilisés`}
              {supplier?.plan === "basic" && `${productCount || 0}/50 produits utilisés`}
              {supplier?.plan === "pro" && "Produits illimités"}
            </div>
          </div>

          {supplier?.plan !== "pro" && (
            <Link
              href="/dashboard/upgrade"
              className="block w-full text-center bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition"
            >
              Passer au plan supérieur
            </Link>
          )}

          <div className="mt-4 space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <span className={supplier?.verified_badge ? "text-green-600" : "text-gray-400"}>
                {supplier?.verified_badge ? "✅" : "⬜"}
              </span>
              Badge vérifié
            </div>
            <div className="flex items-center gap-2">
              <span className={supplier?.is_active ? "text-green-600" : "text-gray-400"}>
                {supplier?.is_active ? "✅" : "⬜"}
              </span>
              Profil actif et visible
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
