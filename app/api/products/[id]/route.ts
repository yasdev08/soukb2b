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

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const isOwner = profile?.id === product.supplier_id;
  if (!isOwner && !product.is_active) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ data: product });
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || profile.role !== "supplier") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params.id;
  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id, supplier_id")
    .eq("id", id)
    .single();

  if (existingError || !existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  if (existing.supplier_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  const fields = [
    "name",
    "description",
    "category_id",
    "unit_price_dzd",
    "moq",
    "moq_unit",
    "stock_status",
    "images",
    "is_active",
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
    .from("products")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(_: NextRequest, context: { params: { id: string } }) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || profile.role !== "supplier") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params.id;
  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id, supplier_id")
    .eq("id", id)
    .single();

  if (existingError || !existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  if (existing.supplier_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
