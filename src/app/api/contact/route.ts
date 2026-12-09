import { NextResponse, type NextRequest } from "next/server";
import { sendEmail } from "@/lib/email";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { contactSchema, parseOrIssues } from "@/lib/validation";
import { siteSettings } from "@/content/site";
import { isPlaceholder } from "@/lib/utils";

const HIDDEN_INPUTS = new Set(["company", "website", "fax"]);

/**
 * Contact + prayer request delivery (Resend) with honeypot + rate limiting.
 * Success is returned even in local dev (email mocked to console) so the
 * form experience can be tested without credentials.
 */
export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, "contact"), {
    limit: 5,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many messages from your network. Please wait a minute.",
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 },
    );
  }

  // Honeypot — always report success to bots, before any real validation.
  if (body && typeof body === "object") {
    const raw = body as Record<string, unknown>;
    for (const key of HIDDEN_INPUTS) {
      if (typeof raw[key] === "string" && raw[key].trim() !== "") {
        return NextResponse.json({ ok: true });
      }
    }
  }

  const parsed = parseOrIssues(contactSchema, body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const { name, email, phone, subject, message, topic } = parsed.data;

  const mailSubject =
    topic === "prayer"
      ? `Prayer request from ${name}`
      : `Website enquiry from ${name}${subject ? `: ${subject}` : ""}`;

  const text = [
    topic === "prayer" ? "PRAYER REQUEST" : "CONTACT FORM",
    "",
    `From: ${name} <${email}>`,
    phone ? `Phone: ${phone}` : null,
    subject ? `Subject: ${subject}` : null,
    "",
    message,
  ]
    .filter(Boolean)
    .join("\n");

  // Preferred inbox → the church's published address → the sender. The last hop
  // only exists so a half-configured deploy never silently swallows a message.
  // const configuredInbox = process.env.CONTACT_INBOX_EMAIL?.trim();
  // const inbox =
  //   configuredInbox && configuredInbox.includes("@") ? configuredInbox : null;
  // const publishedEmail = isPlaceholder(siteSettings.email) ? null : siteSettings.email;
  // const recipients = inbox ?? publishedEmail ?? email;
  const configuredInbox = process.env.CONTACT_INBOX_EMAIL?.trim();

const inbox =
  configuredInbox && configuredInbox.includes("@")
    ? configuredInbox
    : null;

const publishedEmail = isPlaceholder(siteSettings.email)
  ? null
  : siteSettings.email;

const recipients = inbox ?? publishedEmail;

if (!recipients) {
  console.error(
    "[contact] No church recipient email is configured."
  );

  return NextResponse.json(
    {
      ok: false,
      error: "We cannot receive messages at the moment. Please contact the church directly.",
    },
    { status: 503 },
  );
}

  

  if (!inbox) {
    console.warn(
      "[contact] CONTACT_INBOX_EMAIL is not set — enquiry from",
      email,
      "will be delivered to",
      recipients,
    );
  }

  const result = await sendEmail({
    to: recipients,
    subject: mailSubject,
    text,
    replyTo: email,
  });

  if (!result.delivered) {
    return NextResponse.json(
      { ok: false, error: "We could not send your message. Please try again." },
      { status: 502 },
    );
  }

  if (result.mocked) {
    console.warn(
      "[contact] RESEND_API_KEY / EMAIL_FROM are missing — the message from",
      email,
      "was not delivered anywhere",
    );
  }

  return NextResponse.json({ ok: true, mocked: result.mocked });
}
