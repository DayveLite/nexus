const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));

type NexusEmailOptions = {
  preheader: string;
  title: string;
  body: string;
  name?: string;
  cta?: { label: string; url: string };
  footerNote?: string;
  unsubscribeUrl?: string;
  postalAddress?: string;
};

export function renderNexusEmail(options: NexusEmailOptions) {
  const name = options.name ? escapeHtml(options.name) : "";
  const body = escapeHtml(options.body).replace(/\r?\n/g, "<br/>");
  const cta = options.cta
    ? `<tr><td align="left" style="padding:28px 0 8px"><a href="${escapeHtml(options.cta.url)}" style="display:inline-block;padding:14px 22px;border-radius:10px;background:linear-gradient(100deg,#7657ff,#3978ff);color:#fff;text-decoration:none;font-weight:700;font-size:14px">${escapeHtml(options.cta.label)}</a></td></tr>`
    : "";
  const unsubscribe = options.unsubscribeUrl
    ? `<a href="${escapeHtml(options.unsubscribeUrl)}" style="color:#a9a0ff;text-decoration:underline">Unsubscribe</a>`
    : "";
  const footerAddress = options.postalAddress ? escapeHtml(options.postalAddress) : "";
  const footerNote = options.footerNote ? escapeHtml(options.footerNote) : "You’re receiving this because you signed up for The Nexus updates.";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(options.title)}</title></head><body style="margin:0;padding:32px 12px;background:#080b18;font-family:Inter,Arial,sans-serif;color:#f7f7ff"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(options.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#10152a;border:1px solid #252c4c;border-radius:18px;overflow:hidden"><tr><td style="padding:28px 32px;border-bottom:1px solid #252c4c"><div style="font-size:17px;letter-spacing:3px;font-weight:800;color:#fff">THE <span style="background:linear-gradient(90deg,#a78bfa,#60a5fa);-webkit-background-clip:text;background-clip:text;color:#a78bfa">NEXUS</span></div><div style="margin-top:8px;width:76px;height:3px;border-radius:4px;background:linear-gradient(90deg,#8b5cf6,#3b82f6)"></div></td></tr><tr><td style="padding:38px 32px 42px"><div style="font-size:11px;letter-spacing:2px;color:#a99cff;font-weight:700;margin-bottom:18px">A NETWORK FOR AMBITIOUS MINDS</div><h1 style="font-size:30px;line-height:1.2;letter-spacing:-.7px;color:#fff;margin:0 0 20px">${escapeHtml(options.title)}</h1>${name ? `<p style="font-size:15px;line-height:1.7;color:#d6d9eb;margin:0 0 16px">Hi ${name},</p>` : ""}<p style="font-size:15px;line-height:1.85;color:#c6cbe0;margin:0">${body}</p><table role="presentation" cellspacing="0" cellpadding="0" border="0">${cta}</table></td></tr><tr><td style="padding:22px 32px;background:#0c1021;border-top:1px solid #252c4c"><p style="font-size:12px;line-height:1.7;color:#8991ad;margin:0 0 8px">${footerNote}</p>${footerAddress ? `<p style="font-size:11px;line-height:1.6;color:#77809d;margin:0 0 8px">${footerAddress}</p>` : ""}<p style="font-size:11px;color:#8991ad;margin:0">${unsubscribe}</p><p style="font-size:11px;letter-spacing:1.5px;color:#66708f;margin:18px 0 0">THE NEXUS · WHERE AMBITIOUS MINDS FIND THEIR PEOPLE</p></td></tr></table></td></tr></table></body></html>`;
  const text = [options.title, "", options.name ? `Hi ${options.name},` : "", options.body, "", options.cta ? `${options.cta.label}: ${options.cta.url}` : "", footerNote, footerAddress, options.unsubscribeUrl ? `Unsubscribe: ${options.unsubscribeUrl}` : ""].filter(Boolean).join("\n");
  return { html, text };
}
