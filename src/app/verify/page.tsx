"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

function VerificationStatus() {
  const params = useSearchParams();
  const status = params.get("status") || "pending";
  const content: Record<string, { title: string; message: string }> = {
    success: { title: "Email verified.", message: "Your email is confirmed. You’re now eligible to receive Nexus updates and early-access invitations." },
    already: { title: "Already verified.", message: "Your email address has already been confirmed." },
    expired: { title: "Link expired.", message: "This verification link has expired. Please contact The Nexus team for help." },
    invalid: { title: "Invalid link.", message: "This verification link is invalid or has already been used." },
    error: { title: "Something went wrong.", message: "We couldn’t verify your email right now. Please try again later." },
    pending: { title: "Check your inbox.", message: "Open the verification link we sent to your email address to confirm your place on the list." },
  };
  const item = content[status] || content.invalid;
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#080b18", color: "#f7f7ff", fontFamily: "Inter,Arial,sans-serif" }}>
    <section style={{ width: "100%", maxWidth: 520, padding: 36, border: "1px solid #252c4c", borderRadius: 20, background: "#10152a" }}>
      <div style={{ fontWeight: 800, letterSpacing: 3, marginBottom: 32 }}>THE <span style={{ color: "#a78bfa" }}>NEXUS</span></div>
      <p style={{ color: "#a99cff", fontSize: 11, letterSpacing: 2, fontWeight: 700 }}>EMAIL CONFIRMATION</p>
      <h1 style={{ fontSize: 34, margin: "12px 0" }}>{item.title}</h1>
      <p style={{ color: "#c6cbe0", lineHeight: 1.8 }}>{item.message}</p>
      <Link href="/" style={{ display: "inline-block", marginTop: 24, padding: "13px 20px", borderRadius: 9, background: "linear-gradient(100deg,#7657ff,#3978ff)", color: "white", textDecoration: "none", fontWeight: 700 }}>Return to The Nexus</Link>
    </section>
  </main>;
}
export default function VerifyPage() {
  return <Suspense fallback={<main style={{ minHeight: "100vh", background: "#080b18" }} />}><VerificationStatus /></Suspense>;
}
