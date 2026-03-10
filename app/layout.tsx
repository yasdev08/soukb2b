// app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { createServerClient } from "@/lib/supabase-server";
import { Navbar } from "@/components/ui/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Souk B2B — Fournisseurs grossistes vérifiés en Algérie",
  description:
    "Connectez-vous avec des fournisseurs grossistes vérifiés en Algérie. La plateforme B2B pour les e-commerçants algériens.",
  keywords: "grossiste algérie, fournisseur algérie, b2b algérie, ecommerce algérie",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createServerClient();
  const { data: { session } } = await supabase.auth.getSession();

  return (
    <html lang="fr">
      <body className={inter.className}>
        <Navbar session={session} />
        <main className="min-h-screen bg-gray-50">{children}</main>
        <footer className="bg-white border-t mt-16 py-10 text-center text-sm text-gray-500">
          © 2025 Souk B2B · Algérie · Tous droits réservés
        </footer>
      </body>
    </html>
  );
}
