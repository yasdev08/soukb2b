"use client";
// app/auth/signup/page.tsx

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { WILAYAS } from "@/types";

type Step = "role" | "account" | "supplier-info";
type Role = "seller" | "supplier";

function getSignupErrorMessage(error: { message?: string; status?: number } | null): string {
  if (!error) return "Une erreur est survenue. Veuillez reessayer.";

  const rawMessage = (error.message || "").toLowerCase();

  if (error.status === 429 || rawMessage.includes("email rate limit exceeded")) {
    return "Trop de tentatives d'email. Veuillez patienter environ 60 secondes puis reessayer.";
  }

  if (rawMessage.includes("user already registered")) {
    return "Un compte avec cet email existe deja.";
  }

  return error.message || "Une erreur est survenue. Veuillez reessayer.";
}

export default function SignupPage() {
  const searchParams = useSearchParams();
  const initialRole = (searchParams.get("role") as Role) || null;

  const [step, setStep] = useState<Step>(initialRole ? "account" : "role");
  const [role, setRole] = useState<Role>(initialRole || "seller");

  // Account fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Supplier-specific fields
  const [businessName, setBusinessName] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const supabase = createClient();

  // Step 1 — Role selection
  function handleRoleSelect(r: Role) {
    setRole(r);
    setStep("account");
  }

  // Step 2 — Account creation
  async function handleAccountSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (role === "supplier") {
      setStep("supplier-info");
      return;
    }

    // Seller → create account directly
    await createAccount();
  }

  // Step 3 — Supplier info then create
  async function handleSupplierSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    await createAccount();
  }

  async function createAccount() {
    setLoading(true);
    setError("");

    // 1. Sign up with Supabase Auth
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
        },
      },
    });

    if (signUpError) {
      setLoading(false);
      setError(getSignupErrorMessage(signUpError));
      return;
    }

    // 2. If supplier, create supplier profile
    if (role === "supplier" && data.user) {
      const { error: supplierError } = await supabase
        .from("suppliers")
        .insert({
          id: data.user.id,
          business_name: businessName,
          wilaya,
          whatsapp,
          description,
          is_active: false, // pending admin approval
        });

      if (supplierError) {
        setLoading(false);
        setError("Erreur lors de la création du profil fournisseur.");
        return;
      }
    }

    setLoading(false);

    // Redirect
    if (role === "supplier") {
      router.push("/dashboard?welcome=1");
    } else {
      router.push("/?welcome=1");
    }
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="bg-white rounded-2xl border shadow-sm w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 text-white">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">🏪</span>
            <span className="font-bold text-lg">Souk B2B</span>
          </div>
          <p className="text-blue-100 text-sm">
            {step === "role" && "Créez votre compte gratuit"}
            {step === "account" && (role === "supplier" ? "Nouveau fournisseur" : "Nouveau compte acheteur")}
            {step === "supplier-info" && "Informations de votre entreprise"}
          </p>
        </div>

        {/* Progress dots */}
        {role === "supplier" && step !== "role" && (
          <div className="flex items-center justify-center gap-2 py-4 border-b">
            {(["account", "supplier-info"] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                  step === s
                    ? "bg-blue-600 text-white"
                    : (step === "supplier-info" && s === "account")
                    ? "bg-green-500 text-white"
                    : "bg-gray-200 text-gray-500"
                }`}>
                  {step === "supplier-info" && s === "account" ? "✓" : i + 1}
                </div>
                {i < 1 && <div className="w-8 h-0.5 bg-gray-200" />}
              </div>
            ))}
          </div>
        )}

        <div className="px-8 py-6">

          {/* STEP 1: Role selection */}
          {step === "role" && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-6 text-center">
                Je suis...
              </h2>
              <div className="space-y-3">
                <button
                  onClick={() => handleRoleSelect("seller")}
                  className="w-full border-2 border-gray-200 hover:border-blue-400 rounded-xl p-4 text-left transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">🛍️</span>
                    <div>
                      <div className="font-semibold text-gray-900 group-hover:text-blue-700">
                        Acheteur / E-commerçant
                      </div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        Je cherche des fournisseurs grossistes pour mon activité
                      </div>
                    </div>
                    <span className="ml-auto text-gray-300 group-hover:text-blue-400 text-xl">→</span>
                  </div>
                  <div className="mt-2 ml-[52px]">
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                      100% gratuit
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSelect("supplier")}
                  className="w-full border-2 border-gray-200 hover:border-blue-400 rounded-xl p-4 text-left transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">🏭</span>
                    <div>
                      <div className="font-semibold text-gray-900 group-hover:text-blue-700">
                        Fournisseur / Grossiste
                      </div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        Je vends en gros et je veux trouver de nouveaux clients
                      </div>
                    </div>
                    <span className="ml-auto text-gray-300 group-hover:text-blue-400 text-xl">→</span>
                  </div>
                  <div className="mt-2 ml-[52px]">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                      Essai gratuit disponible
                    </span>
                  </div>
                </button>
              </div>

              <p className="text-center text-sm text-gray-500 mt-6">
                Déjà un compte?{" "}
                <Link href="/auth/login" className="text-blue-600 hover:underline">
                  Se connecter
                </Link>
              </p>
            </div>
          )}

          {/* STEP 2: Account details */}
          {step === "account" && (
            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Nom complet <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Votre nom et prénom"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Mot de passe <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 caractères"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {role === "supplier" ? "Suivant →" : loading ? "Création..." : "Créer mon compte"}
              </button>

              <button
                type="button"
                onClick={() => setStep("role")}
                className="w-full text-sm text-gray-500 hover:text-gray-700 transition"
              >
                ← Retour
              </button>
            </form>
          )}

          {/* STEP 3: Supplier info */}
          {step === "supplier-info" && (
            <form onSubmit={handleSupplierSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Nom du commerce / entreprise <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ex: Grossiste Mode Alger"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Wilaya <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={wilaya}
                  onChange={(e) => setWilaya(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">Sélectionner votre wilaya</option>
                  {WILAYAS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Numéro WhatsApp <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <span className="flex items-center px-3 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-600">
                    🇩🇿 +213
                  </span>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="0555 123 456"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Les acheteurs vous contacteront via WhatsApp</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Description de votre activité
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Ex: Grossiste en vêtements et accessoires, livraison dans toute l'Algérie..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
                ⏳ Votre profil sera examiné par notre équipe avant d'être publié (sous 24h).
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? "Création du compte..." : "Créer mon compte fournisseur"}
              </button>

              <button
                type="button"
                onClick={() => setStep("account")}
                className="w-full text-sm text-gray-500 hover:text-gray-700 transition"
              >
                ← Retour
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

