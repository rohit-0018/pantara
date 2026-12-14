// connectors.connectGoogle / disconnectGoogle / sendMail / saveToDrive: the person's own Google, never the company's (client chat 2026-12-02).
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { encrypt, openSecret } from "@/core/secret";
import { seal, unseal } from "@/core/login-flow";
import { googleAccess, markReconnect, RECONNECT_SAYS } from "@/core/google-access";
import { googlePort, googleClient, GoogleAuthLost, GMAIL_SEND_SCOPE, type GoogleGrant, type DriveUpload } from "@/core/ports/google";
import { renderOffice } from "@/core/engine/office";
import { aiWorkById, pictureFile, siteLogo } from "@/modules/studio/ai-queries";
import { downloadOf, officeOf } from "@/modules/studio/ai-download";
import { MailDraft, DriveAs, DriveId, EdDoc } from "../schema";
import { fromEditor } from "../doc-json";

const GRANT_MS = 10 * 60_000;
type Sealed = Omit<GoogleGrant, "expiresAt"> & { expiresAt: number };
/** The callback hands the act Google's answer sealed, so an act trusts nothing a form could type (accounts.connectLogin's rule). */
export const sealGrant = (g: GoogleGrant) => seal("google-grant", { ...g, expiresAt: +g.expiresAt }, GRANT_MS);
const openGrant = (blob: string) => unseal<"google-grant", Sealed>("google-grant", blob);
const OFF = "Google is not set up on Pantara yet.";
const DRIVE_OFF = "Google refused access to Drive (error 403): reconnect Google and leave the Drive box ticked; if it still fails, Drive is not switched on for Pantara yet.";

export const connectGoogle = defineAct({
  name: "connectors.connectGoogle",
  input: z.object({ grant: z.string().min(20).max(12_000) }),
  requires: "session",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const g = openGrant(input.grant);
    if (!g) throw new Refused("That took too long. Connect Google again.", "bad-ticket");
    // each box on Google's consent screen can be unticked; sending is what the connector is for. Reading the inbox, when the host asks for
    // it, may be left unticked: the reading tools are then simply not offered (connectors/tools.ts)
    if (!g.scopes.includes(GMAIL_SEND_SCOPE)) throw new Refused("Google did not give Pantara permission to send mail you confirm. Connect again and leave that box ticked.", "scopes");
    const prior = await tx.selectFrom("google_connections").select(["id", "subject", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    const row = { subject: g.subject, email: g.email, scopes: g.scopes.join(" ").slice(0, 2000), access_enc: encrypt(g.access), refresh_enc: g.refresh ? encrypt(g.refresh) : prior?.subject === g.subject ? prior.refresh_enc : null, expires_at: new Date(g.expiresAt), state: "live", updated_at: new Date() };
    if (prior) await tx.updateTable("google_connections").set(row).where("id", "=", prior.id).execute();
    else await tx.insertInto("google_connections").values({ id: uuidv7(), person_id: actor.personId, ...row }).execute();
    await emit({ name: "google.connected", subjectType: "person", subjectId: actor.personId, data: { again: !!prior } });
    return did(`Google connected as ${g.email}.`, { href: "/studio" });
  },
});

export const disconnectGoogle = defineAct({
  name: "connectors.disconnectGoogle",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("google_connections").select(["id", "email", "access_enc", "refresh_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("Google is not connected.", "not-connected");
    await tx.deleteFrom("google_connections").where("id", "=", c.id).execute();
    await emit({ name: "google.disconnected", subjectType: "person", subjectId: actor.personId });
    const token = openSecret(c.refresh_enc) ?? openSecret(c.access_enc);
    const port = googlePort() ?? googleClient(); // a grant made before the connector was hidden is revoked all the same
    if (token && port) void port.revoke(token).catch((e) => log.warn({ err: String(e) }, "google revoke failed")); // the row is gone either way
    return did(`Google (${c.email}) disconnected. Pantara no longer reads or sends your mail.`);
  },
});

/** RFC 2047 for a header that is not plain ASCII. */
const word = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);
export function rawMail(from: string, m: MailDraft): string {
  const body = Buffer.from(m.body.replace(/\r?\n/g, "\r\n")).toString("base64").replace(/.{76}/g, "$&\r\n");
  return [`From: ${from}`, `To: ${m.to.join(", ")}`, `Subject: ${word(m.subject)}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", body].join("\r\n");
}

/** Only a member's press on the draft card reaches this; the agent's gmail_send draws the card and never calls it (tiers.ts: never). */
export const sendMail = defineAct({
  name: "connectors.sendMail",
  input: MailDraft.extend({ draftId: z.string().uuid(), share: z.array(DriveId).max(5).default([]) }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = googlePort();
    if (!port) throw new Refused(OFF, "off");
    // the card comes back after a reload; one draft is one mail, two presses at once wait on the person's row
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst();
    const spent = await tx.selectFrom("events").select("id").where("name", "=", "mail.sent").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'draft' = ${input.draftId}`).executeTakeFirst();
    if (spent) throw new Refused("This mail was sent already.", "sent");
    const a = await googleAccess(actor.personId);
    if (!a.ok) throw new Refused(a.why === "reconnect" ? RECONNECT_SAYS : a.why === "off" ? OFF : "Connect Google first, from the Studio or Settings.", a.why === "none" ? "not-connected" : a.why, { href: "/settings#connectors" });
    const owned = input.share.length ? await tx.selectFrom("events").select(sql<string>`data->>'file'`.as("file")).where("name", "=", "drive.saved").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'file' = any(${input.share})`).execute() : [];
    if (owned.length < new Set(input.share).size) throw new Refused("Not sent: a file to share is not one Pantara saved to your Drive.", "not-yours");
    await emit({ name: "mail.sent", subjectType: "person", subjectId: actor.personId, data: { to: input.to.length, draft: input.draftId, shared: input.share.length } });
    const since = new Date();
    try {
      for (const file of new Set(input.share)) for (const to of input.to) {
        // a link they cannot open is worse than no mail
        await port.share(a.token, file, to).catch((e) => { if (e instanceof GoogleAuthLost) throw e; throw new Refused(`Not sent: Google Drive would not share the file with ${to}. Nothing was sent (anyone listed before them may already see the file); untick sharing or try again.`, "share-failed"); });
      }
      await port.send(a.token, rawMail(a.email, input));
    }
    catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(RECONNECT_SAYS, "reconnect", { href: "/settings#connectors", afterRollback: () => markReconnect(actor.personId, since) });
      throw e;
    }
    return did(`Sent from ${a.email} to ${input.to.join(", ")}.${input.share.length ? ` They can view the linked ${input.share.length === 1 ? "file" : "files"} in Google Drive.` : ""}`);
  },
});

const GOOGLE_TYPE = { doc: "application/vnd.google-apps.document", sheet: "application/vnd.google-apps.spreadsheet", slides: "application/vnd.google-apps.presentation" } as const;
const OFFICE_FOR = { doc: "docx", sheet: "xlsx", slides: "pptx" } as const;
type Work = NonNullable<Awaited<ReturnType<typeof aiWorkById>>>;

/** The form a piece goes to Drive in when none is asked: its own office file's Google twin, a picture, drawing or page as it is, else a Doc. */
export const driveAsFor = (w: Pick<Work, "office" | "picture_id" | "svg" | "html">): DriveAs => {
  const k = officeOf(w.office)?.kind;
  return k === "xlsx" ? "sheet" : k === "pptx" ? "slides" : w.picture_id || w.svg || w.html ? "file" : "doc";
};

async function driveUpload(w: Work, as: DriveAs, companyId: string): Promise<DriveUpload | string> {
  const name = `${w.title}`.slice(0, 200);
  if (as === "file") {
    const pic = w.picture_id ? await pictureFile(w.id, companyId) : null;
    if (pic) return { name: pic.name, mime: pic.type, body: pic.body };
    const f = downloadOf({ ...w, logo: w.html ? await siteLogo(w.plan_id, companyId) : null });
    return f ? { name: f.name, mime: f.type, body: Buffer.from(f.body) } : "This piece has nothing to save yet.";
  }
  const office = officeOf(w.office);
  if (office?.kind === OFFICE_FOR[as]) {
    const made = await renderOffice(office.kind, office.spec);
    if (made.ok) return { name, mime: made.mime, body: made.bytes, as: GOOGLE_TYPE[as] };
  }
  if (as !== "doc") return `This piece is not a ${as === "sheet" ? "spreadsheet" : "slide deck"}: save it as a Doc or a file.`;
  // Drive turns Markdown into a Doc with its headings, lists and bold (Docs API not needed)
  return w.body?.trim() ? { name, mime: "text/markdown", body: Buffer.from(`# ${w.title}\n\n${w.body.trim()}\n`), as: GOOGLE_TYPE.doc } : "This piece has no text to make a Doc of: save it as a file.";
}

/** A finished piece into the person's own Drive, in the Pantara folder; the Studio's drive_save runs it only on the member's own words this turn. */
export const saveToDrive = defineAct({
  name: "connectors.saveToDrive",
  input: z.object({ workId: z.string().uuid(), as: DriveAs.optional() }),
  requires: "company",
  rate: { gate: "connectors.save", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = googlePort();
    if (!port) throw new Refused(OFF, "off");
    const w = await aiWorkById(input.workId, actor.companyId!);
    if (!w || w.state !== "done") throw new Refused("Only a finished piece Pantara AI made for your company can be saved to Drive.", "not-found");
    const as = input.as ?? driveAsFor(w);
    const f = await driveUpload(w, as, actor.companyId!);
    if (typeof f === "string") throw new Refused(f, "form");
    // two saves at once would each make a Pantara folder: they wait on the person's row
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst();
    const a = await googleAccess(actor.personId);
    if (!a.ok) throw new Refused(a.why === "reconnect" ? RECONNECT_SAYS : a.why === "off" ? OFF : "Connect Google first, from the Studio or Settings.", a.why === "none" ? "not-connected" : a.why, { href: "/settings#connectors" });
    const since = new Date();
    try {
      const saved = await port.upload(a.token, await port.folder(a.token), f);
      await emit({ name: "drive.saved", subjectType: "person", subjectId: actor.personId, data: { file: saved.id, link: saved.link, name: saved.name, work: w.id, as } });
      const what = as === "doc" ? "a Google Doc" : as === "sheet" ? "a Google Sheet" : as === "slides" ? "Google Slides" : "a file";
      return did(`Saved "${saved.name}" to your Google Drive as ${what}, in the Pantara folder.`, { href: saved.link, shows: { ...saved, as } });
    } catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(RECONNECT_SAYS, "reconnect", { href: "/settings#connectors", afterRollback: () => markReconnect(actor.personId, since) });
      const status = (e as { status?: number }).status;
      if (status) throw new Refused(status === 403 ? DRIVE_OFF : `Google did not take it (error ${status}). Try again in a moment.`, "google");
      throw e;
    }
  },
});

/** A Google Doc Pantara saved for this person, changed in place; the Studio's drive_edit_doc runs it only on the member's own words this turn. */
export const editDoc = defineAct({
  name: "connectors.editDoc",
  input: z.object({ file: DriveId, change: z.enum(["replace", "append", "heading"]), find: z.string().trim().min(1).max(2000).optional(), text: z.string().trim().min(1).max(20_000) }),
  requires: "session",
  rate: { gate: "connectors.save", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = googlePort();
    if (!port) throw new Refused(OFF, "off");
    const saved = await tx.selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'file' = ${input.file}`).where(sql<boolean>`data->>'as' = 'doc'`).executeTakeFirst();
    if (!saved) throw new Refused("Only a Google Doc Pantara saved to your Drive can be changed here.", "not-yours");
    const doc = saved.data as { name: string; link: string };
    if (input.change !== "append" && !input.find) throw new Refused("Say which passage or heading to change.", "find");
    if (input.change === "heading" && /\n/.test(input.text)) throw new Refused("A heading is one line.", "find");
    const a = await googleAccess(actor.personId);
    if (!a.ok) throw new Refused(a.why === "reconnect" ? RECONNECT_SAYS : a.why === "off" ? OFF : "Connect Google first, from the Studio or Settings.", a.why === "none" ? "not-connected" : a.why, { href: "/settings#connectors" });
    const since = new Date();
    try {
      let n: number;
      if (input.change === "heading") {
        const now = await port.docRead(a.token, input.file);
        if (!now) throw new Refused("That Doc is no longer in your Drive.", "gone");
        const h = now.headings.find((x) => x.text.toLowerCase() === input.find!.toLowerCase());
        if (!h) throw new Refused(`No heading reads "${input.find}". Its headings: ${now.headings.map((x) => `"${x.text}"`).join(", ") || "none"}.`, "no-match");
        n = await port.docEdit(a.token, input.file, { heading: { ...h, to: input.text, revision: now.revision } });
      } else n = await port.docEdit(a.token, input.file, input.change === "append" ? { append: input.text } : { replace: { find: input.find!, with: input.text } });
      if (!n) throw new Refused(`Nothing in the Doc reads exactly "${input.find}" (capitals count): read the Doc and quote the passage as it is.`, "no-match");
      await emit({ name: "drive.edited", subjectType: "person", subjectId: actor.personId, data: { file: input.file, change: input.change, places: n } });
      const what = input.change === "append" ? "added a section at the end" : input.change === "heading" ? "rewrote the heading" : `changed ${n === 1 ? "the passage" : `${n} places`}`;
      return did(`In the Google Doc "${doc.name}", ${what}.`, { href: doc.link });
    } catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(RECONNECT_SAYS, "reconnect", { href: "/settings#connectors", afterRollback: () => markReconnect(actor.personId, since) });
      const status = (e as { status?: number }).status;
      if (status === 400 && input.change === "heading") throw new Refused("The Doc changed while it was being edited. Ask again.", "changed");
      if (status) throw new Refused(status === 403 ? DRIVE_OFF : `Google did not take it (error ${status}). Try again in a moment.`, "google");
      throw e;
    }
  },
});

/** The member's own edit of a Doc Pantara saved for them, from the side panel's editor: the whole body in one guarded batchUpdate (owner 2026-12-05). */
export const writeDoc = defineAct({
  name: "connectors.writeDoc",
  input: z.object({ file: DriveId, revision: z.string().min(1).max(200), doc: EdDoc }),
  requires: "session",
  rate: { gate: "connectors.save", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = googlePort();
    if (!port) throw new Refused(OFF, "off");
    const saved = await tx.selectFrom("events").select("data").where("name", "=", "drive.saved").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'file' = ${input.file}`).where(sql<boolean>`data->>'as' = 'doc'`).executeTakeFirst();
    if (!saved) throw new Refused("Only a Google Doc Pantara saved to your Drive can be changed here.", "not-yours");
    const doc = saved.data as { name: string; link: string };
    const a = await googleAccess(actor.personId);
    if (!a.ok) throw new Refused(a.why === "reconnect" ? RECONNECT_SAYS : a.why === "off" ? OFF : "Connect Google first, from the Studio or Settings.", a.why === "none" ? "not-connected" : a.why, { href: "/settings#connectors" });
    const { parts, locked } = fromEditor(input.doc);
    const LAYOUT = "The tables or pictures in this Doc are not the ones you opened. Reload it and edit again; change tables and pictures in Google Docs.";
    if (locked.some((id, i) => id !== i)) throw new Refused(LAYOUT, "layout");
    const since = new Date();
    try {
      const r = await port.docWrite(a.token, input.file, { revision: input.revision, parts });
      if (r === "gone") throw new Refused("That Doc is no longer in your Drive.", "gone");
      if (r === "changed") throw new Refused("Someone changed this Doc in Google meanwhile. Reload it and edit again.", "changed");
      if (r === "layout") throw new Refused(LAYOUT, "layout");
      if (r === "near") throw new Refused("Text cannot sit right beside a table or picture there: put it in the paragraph above or below.", "near");
      if (r === "unsure") throw new Refused("We couldn't confirm the save. Reload the Doc to check it before editing again.", "unsure");
      if (r === "unchanged") return did(`Nothing changed in the Google Doc "${doc.name}".`, { href: doc.link });
      await emit({ name: "doc.written", subjectType: "person", subjectId: actor.personId, data: { file: input.file, paragraphs: parts.flat().length, regions: parts.length } });
      return did(`Saved your changes to the Google Doc "${doc.name}".`, { href: doc.link });
    } catch (e) {
      if (e instanceof GoogleAuthLost) throw new Refused(RECONNECT_SAYS, "reconnect", { href: "/settings#connectors", afterRollback: () => markReconnect(actor.personId, since) });
      const status = (e as { status?: number }).status;
      if (status) throw new Refused(status === 403 ? DRIVE_OFF : `Google did not take it (error ${status}). Try again in a moment.`, "google");
      throw e;
    }
  },
});
