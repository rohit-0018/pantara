// Settings · Trust Score (client call 2026-10-19, items 9–10): your own score, how it is made and how it moved, in one place, with the two
// choices about it — who reads the figure (score_audience) and whether they also read how it is made (score_detail, 0047). The company
// always reads its own in full. The parts and the raise list are the record's own (ScoreExplained), so the two places can never disagree.
import Link from "next/link";
import { Select } from "@/ui/prim";
import { Dial, Fig, Area, Label } from "@/ui/proto";
import { InstantForm } from "@/ui/InstantForm";
import { AUDIENCE_CHOICES } from "@/core/visibility";
import * as R from "@/app/_actions/records";
import { fmtDate } from "@/core/when";
import { SettingsRoom, Well } from "@/modules/accounts/ui/settings/SettingsRoom";
import { ScoreExplained } from "./record/Score";
import type { RecordView } from "../queries";
import type { Components } from "../score";

export function TrustRoom({ r, live, tz, canEdit }: { r: RecordView; live?: Components; tz: string; canEdit: boolean }) {
  const score = r.score?.value ?? 0;
  const trend = [...r.scoreHistory].reverse(); // oldest first
  const first = trend[0];
  const last = trend[trend.length - 1];
  return (
    <SettingsRoom id="trust" title="Trust Score" sub="Yours in one place: how it moved, who sees it, and how it is made.">
      <div className="grid md:grid-cols-[220px_minmax(0,1fr)] gap-6 items-center">
        <Dial value={score} max={100} size={170} hue="var(--color-verified-deep)" sub="out of 100" />
        <div className="grid gap-4 min-w-0">
          <div className="grid grid-cols-3 gap-4">
            <Fig value={r.tallies.delivered} label="jobs delivered and confirmed" size={26} />
            <Fig value={r.tallies.accepted} label="jobs taken on, ever" size={26} />
            <Fig value={r.tallies.failed} label="failed" size={26} />
          </div>
          {trend.length >= 2 ? (
            <div className="grid gap-1.5">
              <Label>How it moved</Label>
              <Area points={trend.map((h) => h.score)} height={80} hue="var(--color-verified)" labels={trend.map((h) => fmtDate(h.at, tz))}
                note={<><span>{fmtDate(first!.at, tz)} · {first!.score}</span><span>{trend.length} changes</span><span>{fmtDate(last!.at, tz)} · {last!.score}</span></>} />
            </div>
          ) : <p className="text-[13px] text-ink-2">{trend.length === 1 ? "It has been worked out once so far. The chart starts with its next change." : "It has not moved yet. The first confirmed job, check or profile fact writes the first change."}</p>}
          <Link href={`/record/${r.company.handle}/history`} className="justify-self-start text-[13px] font-semibold underline">Every change, with what caused it →</Link>
        </div>
      </div>

      <Well label="Who sees it">
        {canEdit ? (
          <div className="grid md:grid-cols-2 gap-4">
            {/* each saves as it changes, like every other choice in Settings (2026-10-23) */}
            <InstantForm action={R.setScoreAudienceAction} className="grid gap-1.5">
              <label className="grid gap-1.5 text-[13px] font-semibold">Who sees the score
                <Select name="audience" defaultValue={r.company.score_audience}>
                  {AUDIENCE_CHOICES.filter((a) => a.value !== "nobody").map((a) => <option key={a.value} value={a.value}>{a.value === "public" ? "Everyone, signed in or not" : a.label}</option>)}
                </Select>
              </label>
            </InstantForm>
            <InstantForm action={R.setScoreDetailAction} className="grid gap-1.5">
              <label className="grid gap-1.5 text-[13px] font-semibold">What they see
                <Select name="detail" defaultValue={r.company.score_detail}>
                  <option value="full">The score and how it is made</option>
                  <option value="score">The score only</option>
                </Select>
              </label>
            </InstantForm>
          </div>
        ) : <p className="text-[13px] text-ink-2">An owner or manager of the company chooses who sees the score and how much of it.</p>}
        <p className="text-[12.5px] text-ink-2">You always see all of it here and on your record.</p>
      </Well>

      <ScoreExplained r={r} tz={tz} own live={live} />
    </SettingsRoom>
  );
}
