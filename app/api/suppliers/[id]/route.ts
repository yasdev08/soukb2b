import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase-route";

async function getCurrentProfile() {
  const supabase = createRouteClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { supabase, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .single();

  return { supabase, profile };
}

export async function GET(_: NextRequest, context: { params: { id: string } }) {
  const { supabase, profile } = await getCurrentProfile();
  const id = context.params.id;
  const isOwner = profile?.id === id;

  const supplierQuery = supabase.from("suppliers").select("*").eq("id", id).single();
  const productsQuery = supabase
    .from("products")
    .select("*")
    .eq("supplier_id", id)
    .order("created_at", { ascending: false });

  const [{ data: supplier, error: supplierError }, { data: rawProducts, error: productsError }] =
    await Promise.all([supplierQuery, productsQuery]);

  if (supplierError || !supplier) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  if (!isOwner && !supplier.is_active) {
    return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  }

  if (productsError) {
    return NextResponse.json({ error: productsError.message }, { status: 400 });
  }

  const products = isOwner
    ? rawProducts || []
    : (rawProducts || []).filter((p: { is_active: boolean }) => p.is_active);

  return NextResponse.json({ data: { supplier, products } });
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const { supabase, profile } = await getCurrentProfile();
  const id = context.params.id;

  if (!profile || profile.role !== "supplier" || profile.id !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  const fields = [
    "business_name",
    "rc_number",
    "description",
    "logo_url",
    "cover_url",
    "wilaya",
    "address",
    "whatsapp",
    "facebook_url",
    "min_order_dzd",
    "delivery_wilayas",
  ];

  for (const field of fields) {
    if (field in body) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("suppliers")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}
