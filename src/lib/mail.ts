import "server-only";
import { logError } from "@/lib/monitor";
import nodemailer from "nodemailer";
import { APP_NAME } from "./config";

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "127.0.0.1",
  port: Number(process.env.SMTP_PORT || 1025),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

function layout(title: string, body: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f7f1ea;padding:24px">
  <div style="max-width:480px;margin:auto;background:#fffdfa;border-radius:16px;padding:28px">
    <h2 style="margin:0 0 4px;color:#1b1410;font-family:Georgia,serif;letter-spacing:.08em;text-transform:uppercase">${APP_NAME}</h2>
    <h3 style="margin:16px 0 8px;color:#111">${title}</h3>
    <p style="color:#333;line-height:1.5">${body}</p>
    ${cta ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#1b1410;color:#f2e8dc;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">${cta.label}</a></p>
    <p style="color:#777;font-size:12px">Si el botón no funciona, copiá este enlace:<br>${cta.url}</p>` : ""}
  </div></body></html>`;
}

/** Envía un mail. Si falla (por ejemplo, sin servidor de correo), lo deja en la consola. */
export async function sendMail(to: string, subject: string, title: string, body: string, cta?: { label: string; url: string }) {
  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM || `${APP_NAME} <no-responder@localhost>`,
      to,
      subject,
      html: layout(title, body, cta),
      text: `${title}\n\n${body.replace(/<[^>]+>/g, "")}${cta ? `\n\n${cta.label}: ${cta.url}` : ""}`,
    });
  } catch (err) {
    await logError("mail", err, { path: `mail «${subject}»` });
    if (cta) console.info(`[mail] Enlace: ${cta.url}`);
  }
}
