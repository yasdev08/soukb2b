import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase-route";
import { PLAN_LIMITS } from "@/lib/plan_limits";
import type { SupplierPlan } from "@/types";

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

export async function GET(request: NextRequest) {
  const { supabase, profile } = await getCurrentProfile();
  const supplierId = request.nextUrl.searchParams.get("supplier_id");

  if (supplierId) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("supplier_id", supplierId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data });
  }

  if (!profile || profile.role !== "supplier") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("supplier_id", profile.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || profile.role !== "supplier") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const name = String(body?.name || "").trim();
  const unitPrice = Number(body?.unit_price_dzd);
  const moq = Number(body?.moq);
  const moqUnit = String(body?.moq_unit || "piece").trim();
  const stockStatus = String(body?.stock_status || "in_stock");
  const images = Array.isArray(body?.images) ? body.images : [];

  if (!name || Number.isNaN(unitPrice) || unitPrice <= 0 || Number.isNaN(moq) || moq <= 0) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const [{ data: supplier, error: supplierError }, { count, error: countError }] =
    await Promise.all([
      supabase.from("suppliers").select("plan").eq("id", profile.id).single(),
      supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("supplier_id", profile.id),
    ]);

  if (supplierError || !supplier) {
    return NextResponse.json({ error: "Supplier profile not found" }, { status: 400 });
  }

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 400 });
  }

  const plan = supplier.plan as SupplierPlan;
  const limit = PLAN_LIMITS[plan]?.products ?? PLAN_LIMITS.free.products;
  if ((count || 0) >= limit) {
    return NextResponse.json(
      { error: "Plan product limit reached", limit, count: count || 0, plan },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      supplier_id: profile.id,
      name,
      description: body?.description ? String(body.description).trim() : null,
      category_id: body?.category_id || null,
      unit_price_dzd: Math.floor(unitPrice),
      moq: Math.floor(moq),
      moq_unit: moqUnit,
      stock_status: stockStatus,
      images,
      is_active: body?.is_active ?? true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
