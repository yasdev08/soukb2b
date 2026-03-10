"use client";
// components/supplier/InquiryForm.tsx

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import type { Supplier, Product } from "@/types";

interface Props {
  supplier: Supplier;
  products: Product[];
  isLoggedIn: boolean;
}

export function InquiryForm({ supplier, products, isLoggedIn }: Props) {
  const [productId, setProductId] = useState("");
  const [message, setMessage] = useState("");
  const [quantity, setQuantity] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) return;

    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    const { error: err } = await supabase.from("inquiries").insert({
      seller_id: user!.id,
      supplier_id: supplier.id,
      product_id: productId || null,
      message,
      quantity: quantity ? parseInt(quantity) : null,
    });

    setLoading(false);

    if (err) {
      setError("Erreur lors de l'envoi. Réessayez.");
    } else {
      setSuccess(true);
      setMessage("");
      setProductId("");
      setQuantity("");
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="bg-white rounded-xl border p-6 text-center">
        <div className="text-2xl mb-3">🔐</div>
        <h3 className="font-semibold text-gray-900 mb-2">
          Connectez-vous pour contacter ce fournisseur
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          Créez un compte gratuit pour envoyer des demandes de renseignements.
        </p>
        <a
          href="/auth/login"
          className="block w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition text-center"
        >
          Se connecter
        </a>
        <a
          href="/auth/signup"
          className="block w-full mt-2 border border-gray-300 text-gray-700 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50 transition text-center"
        >
          Créer un compte
        </a>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
        <div className="text-3xl mb-3">✅</div>
        <h3 className="font-semibold text-green-800 mb-2">Demande envoyée!</h3>
        <p className="text-sm text-green-700">
          {supplier.business_name} va recevoir votre demande et vous contacter.
        </p>
        <button
          onClick={() => setSuccess(false)}
          className="mt-4 text-sm text-green-700 underline"
        >
          Envoyer une autre demande
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border p-6">
      <h3 className="font-semibold text-gray-900 mb-4">
        Contacter {supplier.business_name}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Product selector */}
        {products.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Produit concerné (optionnel)
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Renseignement général</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Quantity */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Quantité souhaitée
          </label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Ex: 50"
            min="1"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Message */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Votre message <span className="text-red-500">*</span>
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            rows={4}
            placeholder="Bonjour, je suis intéressé par vos produits..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading || !message}
          className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {loading ? "Envoi..." : "Envoyer la demande"}
        </button>

        {/* Direct WhatsApp as fallback */}
        {supplier.whatsapp && (
          <a
            href={`https://wa.me/${supplier.whatsapp.replace(/\D/g, "")}?text=Bonjour, je vous contacte via Souk B2B.`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full border border-green-500 text-green-600 py-2.5 rounded-lg text-sm font-medium hover:bg-green-50 transition"
          >
            💬 Contacter sur WhatsApp
          </a>
        )}
      </form>
    </div>
  );
}
