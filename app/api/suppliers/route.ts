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

export async function GET(request: NextRequest) {
  const { supabase } = await getCurrentProfile();
  const q = request.nextUrl.searchParams.get("q");
  const wilaya = request.nextUrl.searchParams.get("wilaya");
  const plan = request.nextUrl.searchParams.get("plan");
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") || 20), 100);

  let query = supabase
    .from("suppliers_with_profile")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(Number.isNaN(limit) ? 20 : limit);

  if (q) {
    query = query.or(`business_name.ilike.%${q}%,description.ilike.%${q}%`);
  }
  if (wilaya) {
    query = query.eq("wilaya", wilaya);
  }
  if (plan) {
    query = query.eq("plan", plan);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || profile.role !== "supplier") {
    return NextResponse.json({ error: "Only suppliers can create profiles" }, { status: 403 });
  }

  const body = await request.json();
  const businessName = String(body?.business_name || "").trim();
  const wilaya = String(body?.wilaya || "").trim();

  if (!businessName || !wilaya) {
    return NextResponse.json({ error: "business_name and wilaya are required" }, { status: 400 });
  }

  const payload = {
    id: profile.id,
    business_name: businessName,
    wilaya,
    whatsapp: body?.whatsapp ? String(body.whatsapp).trim() : null,
    description: body?.description ? String(body.description).trim() : null,
    address: body?.address ? String(body.address).trim() : null,
    facebook_url: body?.facebook_url ? String(body.facebook_url).trim() : null,
    min_order_dzd: body?.min_order_dzd ? Number(body.min_order_dzd) : 0,
    delivery_wilayas: Array.isArray(body?.delivery_wilayas) ? body.delivery_wilayas : [],
  };

  const { data, error } = await supabase
    .from("suppliers")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
