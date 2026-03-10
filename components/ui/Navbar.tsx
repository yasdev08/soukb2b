"use client";
// components/ui/Navbar.tsx

import Link from "next/link";
import { createClient } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";

export function Navbar({ session }: { session: Session | null }) {
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.refresh();
  }

  return (
    <nav className="bg-white border-b sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl">ðŸª</span>
          <span className="font-bold text-gray-900">Souk B2B</span>
          <span className="hidden sm:block text-xs text-gray-400 font-normal">AlgÃ©rie</span>
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-6 text-sm text-gray-600">
          <Link href="/fournisseurs" className="hover:text-gray-900 transition">Fournisseurs</Link>
          <Link href="/categories" className="hover:text-gray-900 transition">CatÃ©gories</Link>
          <Link href="/a-propos" className="hover:text-gray-900 transition">Ã€ propos</Link>
        </div>

        {/* Auth */}
        <div className="flex items-center gap-2">
          {session ? (
            <>
              <Link
                href="/dashboard"
                className="text-sm text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition"
              >
                Tableau de bord
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition"
              >
                DÃ©connexion
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="text-sm text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition"
              >
                Connexion
              </Link>
              <Link
                href="/auth/signup?role=supplier"
                className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition"
              >
                Je suis fournisseur
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

