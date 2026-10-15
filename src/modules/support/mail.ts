import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";

registerTemplate("ticket-receipt", (d) => ({
  subject: `Pantara support · ${d.reference}`,
  text: `Your message to Pantara support was received. Your reference is ${d.reference}. A person will answer at this address.\n\n${env().APP_URL}/help`,
}));

registerTemplate("ticket-to-support", (d) => ({
  subject: `[${d.reference}] ${d.subject}${d.faultCode ? ` · ${d.faultCode}` : ""}`,
  text: `From: ${d.email}\n${d.faultCode ? `Fault: ${d.faultCode}\n` : ""}\n${d.body}\n\nAnswer at ${env().APP_URL}/ops/tickets`,
}));

registerTemplate("ticket-answer", (d) => ({
  subject: `Re: ${d.subject} · ${d.reference}`,
  text: `${d.body}\n\n— Pantara support\n${env().APP_URL}/help`,
}));
