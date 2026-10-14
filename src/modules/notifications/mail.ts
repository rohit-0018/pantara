import { registerTemplate } from "@/core/ports/mailer";
import { env } from "@/core/env";

registerTemplate("digest", (d) => {
  const items = (d.items as { title: string; body: string; href: string }[]) ?? [];
  return {
    subject: `${items.length} thing${items.length === 1 ? "" : "s"} on Pantara`,
    text: items.map((i) => `• ${i.title}${i.body ? ` — ${i.body}` : ""}\n  ${env().APP_URL}${i.href}`).join("\n\n"),
  };
});
