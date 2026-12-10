import { NextResponse } from "next/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { renderNexusEmail } from "@/lib/email/template";

const schema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().email().max(254),
  university: z.string().trim().max(160).optional().default(""),
  field: z.string().trim().max(160).optional().default(""),
  role: z.enum(["Student", "Developer", "Founder", "Designer", "Entrepreneur", "Creator", "Other"]),
  interests: z.array(z.string().max(80)).min(1).max(12),
  intent: z.string().trim().max(1000).optional().default(""),
  consent: z.literal(true),
  referredBy: z.string().trim().max(20).nullable().optional(),
  website: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const input = schema.parse(await req.json());
    if (input.website) return NextResponse.json({ success: true, referralCode: "" });

    const email = input.email.toLowerCase();
    const referralCode = nanoid(10).toUpperCase();
    let referredBy: string | null = null;

    if (input.referredBy) {
      const { data } = await supabaseAdmin.from("waitlist_members").select("referral_code").eq("referral_code", input.referredBy.toUpperCase()).maybeSingle();
      if (data) referredBy = data.referral_code;
    }

    const unsubscribeToken = nanoid(40);
    const { error } = await supabaseAdmin.from("waitlist_members").insert({
      full_name: input.fullName,
      email,
      university: input.university || null,
      field: input.field || null,
      role: input.role,
      interests: input.interests,
      intent: input.intent || null,
      consent: true,
      consent_at: new Date().toISOString(),
      subscribed: true,
      referral_code: referralCode,
      unsubscribe_token: unsubscribeToken,
      referred_by: referredBy,
    });

    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "This email is already on the waitlist." }, { status: 409 });
      throw error;
    }

    let emailSent = false;
    const from = process.env.NEXUS_EMAIL_FROM;
    const apiKey = process.env.RESEND_API_KEY;
    if (from && apiKey) {
      const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
      const unsubscribeUrl = `${base}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
      const inviteUrl = `${base}/?ref=${encodeURIComponent(referralCode)}`;
      const { html, text } = renderNexusEmail({
        preheader: "Your place on The Nexus waitlist is confirmed.",
        title: "You’re on the list.",
        name: input.fullName,
        body: "Your registration is confirmed. The Nexus is bringing together people who are curious, ambitious and ready to build, learn and create alongside one another. We’ll email you when there’s news about early access and the next steps.",
        cta: { label: "Invite your people", url: inviteUrl },
        footerNote: "You’re receiving this because you joined The Nexus waitlist and agreed to receive updates.",
        unsubscribeUrl,
        postalAddress: process.env.NEXUS_POSTAL_ADDRESS,
      });
      try {
        const resend = new Resend(apiKey);
        const result = await resend.emails.send({
          from,
          to: email,
          subject: "You’re on The Nexus waitlist",
          html,
          text,
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        emailSent = !result.error;
      } catch {
        emailSent = false;
      }
    }

    return NextResponse.json({ success: true, referralCode, emailSent }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof z.ZodError ? "Please check the information you entered." : "We couldn't complete your registration. Please try again." }, { status: 400 });
  }
}
