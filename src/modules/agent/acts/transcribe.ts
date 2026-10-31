// agent.transcribe — the Studio mic's audio to words where the browser has no dictation; writes nothing, free until priced (design/29 §Dictation)
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { transcribe, sttConfigured } from "@/core/ports/stt";

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const Input = z.object({
  audio: z.instanceof(Blob).refine((b) => b.size > 0, "No sound was recorded.").refine((b) => b.size <= MAX_AUDIO_BYTES, "That recording is too long. Keep it under two minutes.")
    .refine((b) => b.type.startsWith("audio/"), "That is not a sound recording."),
  lang: z.string().regex(/^[a-z]{2,3}$/).optional().nullable(),
  text: z.string().optional(),
});

export const transcribeAct = defineAct({
  name: "agent.transcribe",
  input: Input,
  requires: "session",
  rate: { gate: "agent.transcribe", subject: (_, a) => a.personId },
  // the wait for the service happens before the transaction opens, so it holds no connection
  async prepare(input) {
    if (!sttConfigured()) throw new Refused("Dictation by voice is not switched on here.", "unavailable");
    const heard = await transcribe(input.audio, input.lang);
    if (!heard.ok) throw new Refused(heard.why, heard.busy ? "busy" : "unavailable");
    return { ...input, text: heard.text };
  },
  async run({ input, actor }) {
    may(actor, "person.self", null);
    return did("Transcribed.", { shows: { text: input.text ?? "" } });
  },
});
