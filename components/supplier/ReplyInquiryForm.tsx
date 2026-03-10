"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-client";
import type { InquiryStatus } from "@/types";

interface ReplyInquiryFormProps {
  inquiryId: string;
  initialReply?: string | null;
  initialStatus: InquiryStatus;
}

export function ReplyInquiryForm({
  inquiryId,
  initialReply = "",
  initialStatus,
}: ReplyInquiryFormProps) {
  const supabase = createClient();
  const router = useRouter();

  const [reply, setReply] = useState(initialReply || "");
  const [status, setStatus] = useState<InquiryStatus>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const trimmedReply = reply.trim();
    const updatePayload: {
      status: InquiryStatus;
      supplier_reply: string | null;
      replied_at: string | null;
    } = {
      status,
      supplier_reply: trimmedReply || null,
      replied_at: status === "replied" ? new Date().toISOString() : null,
    };

    const { error: updateError } = await supabase
      .from("inquiries")
      .update(updatePayload)
      .eq("id", inquiryId);

    setLoading(false);

    if (updateError) {
      setError("Erreur lors de la mise a jour. Reessayez.");
      return;
    }

    setSuccess("Mise a jour enregistree.");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 mt-3">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Votre reponse
        </label>
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={3}
          placeholder="Repondez au client ici..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Statut
        </label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as InquiryStatus)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="pending">En attente</option>
          <option value="replied">Repondu</option>
          <option value="closed">Ferme</option>
        </select>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {success && <p className="text-xs text-green-600">{success}</p>}

      <button
        type="submit"
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
      >
        {loading ? "Enregistrement..." : "Enregistrer"}
      </button>
    </form>
  );
}
