// lib/supabase-server.ts
// Use this in Server Components and API routes only (never in "use client" files)

import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export const createServerClient = () =>
  createServerComponentClient({ cookies });

export async function getUser() {
  const supabase = createServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();

  return profile;
}

export async function requireAuth() {
  const user = await getUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/auth/login");
  }
  return user;
}

export async function requireSupplier() {
  const user = await requireAuth();
  if (user.role !== "supplier") {
    const { redirect } = await import("next/navigation");
    redirect("/?error=not_supplier");
  }
  return user;
}