import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { Resend } from "resend";
import { renderNexusEmail } from "@/lib/email/template";

const adminAllowed = (email?: string) => !!email && (process.env.ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).includes(email.toLowerCase());
async function requireAdmin() {
  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  return user && adminAllowed(user.email) ? user : null;
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { data, error } = await supabaseAdmin.from("campaigns").select("id,subject,audience_role,sent_count,failed_count,created_at").order("created_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: "Unable to load campaigns." }, { status: 500 });
  return NextResponse.json({ campaigns: data || [] });
}

export async function POST(req: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const input = await req.json().catch(() => null);
  if (!input || typeof input.subject !== "string" || input.subject.trim().length < 3 || input.subject.length > 180 || typeof input.message !== "string" || input.message.trim().length < 5 || input.message.length > 8000 || typeof input.audienceRole !== "string") {
    return NextResponse.json({ error: "Enter a subject, message and valid audience." }, { status: 400 });
  }

  const postal = process.env.NEXUS_POSTAL_ADDRESS;
  const from = process.env.NEXUS_EMAIL_FROM;
  const apiKey = process.env.RESEND_API_KEY;
  if (!postal || !from || !apiKey) return NextResponse.json({ error: "Email is not configured yet. Add RESEND_API_KEY, NEXUS_EMAIL_FROM and NEXUS_POSTAL_ADDRESS." }, { status: 503 });

  let query = supabaseAdmin.from("waitlist_members").select("id,full_name,email,unsubscribe_token").eq("consent", true).eq("subscribed", true).limit(200);
  if (input.audienceRole !== "All") query = query.eq("role", input.audienceRole);
  const { data: members, error } = await query;
  if (error) return NextResponse.json({ error: "Unable to load recipients." }, { status: 500 });
  if (!members?.length) return NextResponse.json({ error: "No eligible recipients for this audience." }, { status: 400 });

  const { data: campaign, error: campaignError } = await supabaseAdmin.from("campaigns").insert({
    subject: input.subject.trim(), message: input.message.trim(), audience_role: input.audienceRole, sent_count: 0, failed_count: 0,
  }).select("id").single();
  if (campaignError || !campaign) return NextResponse.json({ error: "Unable to create campaign record." }, { status: 500 });

  const resend = new Resend(apiKey);
  let sent = 0;
  let failed = 0;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");

  for (let i = 0; i < members.length; i += 20) {
    const batch = members.slice(i, i + 20);
    const results = await Promise.all(batch.map(async member => {
      const unsubscribeUrl = base + "/unsubscribe?token=" + encodeURIComponent(member.unsubscribe_token);
      const { html, text } = renderNexusEmail({
        preheader: input.subject.trim(),
        title: input.subject.trim(),
        name: member.full_name,
        body: input.message.trim(),
        footerNote: "You’re receiving this because you joined The Nexus waitlist and agreed to receive updates.",
        postalAddress: postal,
        unsubscribeUrl,
      });
      try {
        const result = await resend.emails.send({
          from,
          to: member.email,
          subject: input.subject.trim(),
          html,
          text,
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        if (result.error) throw new Error(result.error.message);
        return { member_id: member.id, message_id: result.data?.id || null, status: "sent", error: null };
      } catch (e) {
        return { member_id: member.id, message_id: null, status: "failed", error: e instanceof Error ? e.message : "Delivery failed" };
      }
    }));

    sent += results.filter(result => result.status === "sent").length;
    failed += results.length - results.filter(result => result.status === "sent").length;
    await supabaseAdmin.from("campaign_recipients").insert(results.map(result => ({ ...result, campaign_id: campaign.id })));
  }

  await supabaseAdmin.from("campaigns").update({ sent_count: sent, failed_count: failed }).eq("id", campaign.id);
  return NextResponse.json({ success: true, sent, failed, total: members.length });
}
