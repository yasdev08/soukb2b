import Link from "next/link";
import { createServerClient, requireSupplier } from "@/lib/supabase-server";
import { timeAgo } from "@/lib/utils";
import { ReplyInquiryForm } from "@/components/supplier/ReplyInquiryForm";
import type { InquiryStatus } from "@/types";

type InquiriesPageProps = {
  searchParams?: {
    status?: string;
  };
};

const STATUS_UI: Record<InquiryStatus, { label: string; color: string }> = {
  pending: { label: "En attente", color: "bg-yellow-100 text-yellow-700" },
  replied: { label: "Repondu", color: "bg-green-100 text-green-700" },
  closed: { label: "Ferme", color: "bg-gray-100 text-gray-600" },
};

const STATUS_FILTERS: Array<{ key: "all" | InquiryStatus; label: string }> = [
  { key: "all", label: "Toutes" },
  { key: "pending", label: "En attente" },
  { key: "replied", label: "Repondues" },
  { key: "closed", label: "Fermees" },
];

function normalizeStatus(status?: string): "all" | InquiryStatus {
  if (status === "pending" || status === "replied" || status === "closed") {
    return status;
  }
  return "all";
}

export default async function InquiriesPage({ searchParams }: InquiriesPageProps) {
  const user = await requireSupplier();
  const supabase = createServerClient();
  const selectedStatus = normalizeStatus(searchParams?.status);

  const allCountQuery = supabase
    .from("inquiries")
    .select("*", { count: "exact", head: true })
    .eq("supplier_id", user.id);

  const pendingCountQuery = supabase
    .from("inquiries")
    .select("*", { count: "exact", head: true })
    .eq("supplier_id", user.id)
    .eq("status", "pending");

  const repliedCountQuery = supabase
    .from("inquiries")
    .select("*", { count: "exact", head: true })
    .eq("supplier_id", user.id)
    .eq("status", "replied");

  const closedCountQuery = supabase
    .from("inquiries")
    .select("*", { count: "exact", head: true })
    .eq("supplier_id", user.id)
    .eq("status", "closed");

  let listQuery = supabase
    .from("inquiries")
    .select("id, message, quantity, status, supplier_reply, replied_at, created_at, seller:profiles(full_name, email, phone), product:products(name)")
    .eq("supplier_id", user.id)
    .order("created_at", { ascending: false });

  if (selectedStatus !== "all") {
    listQuery = listQuery.eq("status", selectedStatus);
  }

  const [
    { count: allCount },
    { count: pendingCount },
    { count: repliedCount },
    { count: closedCount },
    { data: inquiries },
  ] = await Promise.all([
    allCountQuery,
    pendingCountQuery,
    repliedCountQuery,
    closedCountQuery,
    listQuery,
  ]);

  const counts: Record<string, number> = {
    all: allCount || 0,
    pending: pendingCount || 0,
    replied: repliedCount || 0,
    closed: closedCount || 0,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Demandes recues</h1>
          <p className="text-sm text-gray-500 mt-1">
            Repondez vite pour augmenter vos chances de conversion.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="text-sm border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition"
        >
          Retour tableau de bord
        </Link>
      </div>

      <div className="bg-white rounded-xl border p-2 mb-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => {
          const isActive = selectedStatus === filter.key;
          const href =
            filter.key === "all"
              ? "/dashboard/inquiries"
              : `/dashboard/inquiries?status=${filter.key}`;

          return (
            <Link
              key={filter.key}
              href={href}
              className={`px-3 py-1.5 rounded-lg text-sm transition ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {filter.label} ({counts[filter.key] || 0})
            </Link>
          );
        })}
      </div>

      {!inquiries || inquiries.length === 0 ? (
        <div className="bg-white rounded-xl border p-14 text-center">
          <div className="text-4xl mb-4">Aucune demande</div>
          <p className="text-sm text-gray-500">
            Les nouvelles demandes des acheteurs apparaitront ici.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq: any) => (
            <div key={inq.id} className="bg-white rounded-xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-gray-900">
                      {inq.seller?.full_name || "Acheteur"}
                    </h2>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        STATUS_UI[inq.status as InquiryStatus]?.color
                      }`}
                    >
                      {STATUS_UI[inq.status as InquiryStatus]?.label || inq.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {timeAgo(inq.created_at)}
                    {inq.product?.name ? ` · Produit: ${inq.product.name}` : ""}
                    {inq.quantity ? ` · Quantite: ${inq.quantity}` : ""}
                  </div>
                  {inq.seller?.email && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      {inq.seller.email}
                    </div>
                  )}
                  {inq.seller?.phone && (
                    <div className="text-xs text-gray-500 mt-0.5">
                      Tel: {inq.seller.phone}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 bg-gray-50 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap">
                {inq.message}
              </div>

              {inq.supplier_reply && (
                <div className="mt-3 bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <p className="text-xs font-medium text-blue-700 mb-1">Votre reponse</p>
                  <p className="text-sm text-blue-900 whitespace-pre-wrap">{inq.supplier_reply}</p>
                </div>
              )}

              <ReplyInquiryForm
                inquiryId={inq.id}
                initialReply={inq.supplier_reply}
                initialStatus={inq.status as InquiryStatus}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
