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
    const verificationToken = nanoid(48);
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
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
      subscribed: false,
      email_verified: false,
      verification_token: verificationToken,
      verification_expires_at: verificationExpiresAt,
      referral_code: referralCode,
      unsubscribe_token: unsubscribeToken,
      referred_by: referredBy,
    });

    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "This email is already on the waitlist." }, { status: 409 });
      throw error;
    }

    const from = process.env.NEXUS_EMAIL_FROM;
    const apiKey = process.env.RESEND_API_KEY;
    if (!from || !apiKey) {
      return NextResponse.json({ success: true, referralCode, verificationEmailSent: false, message: "Registration saved, but email verification is not configured yet." }, { status: 201 });
    }

    const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
    const verificationUrl = `${base}/api/waitlist/verify?token=${encodeURIComponent(verificationToken)}`;
    const { html, text } = renderNexusEmail({
      preheader: "Confirm your email to activate your Nexus waitlist registration.",
      title: "Confirm your email.",
      name: input.fullName,
      body: "Thanks for joining The Nexus waitlist. One quick step remains: confirm that this email address belongs to you. Your registration will be activated after you verify your email. This link expires in 24 hours.",
      cta: { label: "Verify my email", url: verificationUrl },
      footerNote: "You received this email because someone submitted this address to The Nexus waitlist.",
      postalAddress: process.env.NEXUS_POSTAL_ADDRESS,
    });

    try {
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from,
        to: email,
        subject: "Confirm your email for The Nexus",
        html,
        text,
      });
      if (result.error) {
        return NextResponse.json({ success: true, referralCode, verificationEmailSent: false, message: "Your registration was saved, but we could not send the verification email. Contact The Nexus team for assistance." }, { status: 201 });
      }
    } catch {
      return NextResponse.json({ success: true, referralCode, verificationEmailSent: false, message: "Your registration was saved, but we could not send the verification email. Contact The Nexus team for assistance." }, { status: 201 });
    }

    return NextResponse.json({ success: true, referralCode, verificationEmailSent: true }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof z.ZodError ? "Please check the information you entered." : "We couldn't complete your registration. Please try again." }, { status: 400 });
  }
}
