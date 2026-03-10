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

export async function GET() {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (profile.role === "supplier") {
    const { data, error } = await supabase
      .from("inquiries")
      .select(
        "id, message, quantity, status, supplier_reply, replied_at, created_at, seller:profiles(full_name, email, phone), product:products(name)"
      )
      .eq("supplier_id", profile.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data });
  }

  const { data, error } = await supabase
    .from("inquiries")
    .select(
      "id, message, quantity, status, supplier_reply, replied_at, created_at, supplier:suppliers(business_name, whatsapp), product:products(name)"
    )
    .eq("seller_id", profile.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile || profile.role !== "seller") {
    return NextResponse.json({ error: "Only sellers can create inquiries" }, { status: 403 });
  }

  const body = await request.json();
  const supplierId = String(body?.supplier_id || "").trim();
  const productId = body?.product_id ? String(body.product_id).trim() : null;
  const message = String(body?.message || "").trim();
  const quantity = body?.quantity !== undefined && body?.quantity !== null ? Number(body.quantity) : null;

  if (!supplierId || message.length < 3) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (quantity !== null && (Number.isNaN(quantity) || quantity <= 0)) {
    return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("inquiries")
    .insert({
      seller_id: profile.id,
      supplier_id: supplierId,
      product_id: productId,
      message,
      quantity: quantity ? Math.floor(quantity) : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
