import { NextRequest, NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabase-route";
import type { InquiryStatus } from "@/types";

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
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params.id;
  const { data, error } = await supabase.from("inquiries").select("*").eq("id", id).single();
  if (error || !data) {
    return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
  }

  if (data.seller_id !== profile.id && data.supplier_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ data });
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const { supabase, profile } = await getCurrentProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params.id;
  const { data: inquiry, error: inquiryError } = await supabase
    .from("inquiries")
    .select("id, seller_id, supplier_id, status")
    .eq("id", id)
    .single();

  if (inquiryError || !inquiry) {
    return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  if (profile.role === "supplier" && inquiry.supplier_id === profile.id) {
    if (typeof body?.supplier_reply === "string") {
      updates.supplier_reply = body.supplier_reply.trim();
    }

    if (
      body?.status === "pending" ||
      body?.status === "replied" ||
      body?.status === "closed"
    ) {
      updates.status = body.status as InquiryStatus;
      updates.replied_at =
        body.status === "replied" ? new Date().toISOString() : null;
    } else if (typeof body?.supplier_reply === "string" && inquiry.status !== "replied") {
      updates.status = "replied";
      updates.replied_at = new Date().toISOString();
    }
  } else if (profile.role === "seller" && inquiry.seller_id === profile.id) {
    if (body?.status !== "closed") {
      return NextResponse.json(
        { error: "Sellers are only allowed to close inquiries" },
        { status: 403 }
      );
    }
    updates.status = "closed";
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("inquiries")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}
