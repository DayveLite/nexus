import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token || token.length < 20) {
    return NextResponse.redirect(new URL("/verify?status=invalid", req.url));
  }

  const { data: member, error } = await supabaseAdmin
    .from("waitlist_members")
    .select("id,email_verified,verification_expires_at")
    .eq("verification_token", token)
    .maybeSingle();

  if (error || !member) return NextResponse.redirect(new URL("/verify?status=invalid", req.url));
  if (member.email_verified) return NextResponse.redirect(new URL("/verify?status=already", req.url));
  if (!member.verification_expires_at || new Date(member.verification_expires_at).getTime() < Date.now()) {
    return NextResponse.redirect(new URL("/verify?status=expired", req.url));
  }

  const { error: updateError } = await supabaseAdmin
    .from("waitlist_members")
    .update({
      email_verified: true,
      subscribed: true,
      verification_token: null,
      verification_expires_at: null,
    })
    .eq("id", member.id);

  if (updateError) return NextResponse.redirect(new URL("/verify?status=error", req.url));
  return NextResponse.redirect(new URL("/verify?status=success", req.url));
}
