// Settings · Trust Score (client call 2026-10-19, items 9–10): your own score, how it is made and how it moved, in one place, with the two
// choices about it: who reads the figure (score_audience) and whether they also read how it is made (score_detail, 0047). The company
// always reads its own in full. The parts and the raise list are the record's own (ScoreExplained), so the two places can never disagree.
// Flat (2026-11-27): the figures as one rectangle cut by hairlines, the chart's dates in the body face, the two choices as rows.
import Link from "next/link";
import { Select } from "@/ui/prim";
import { Dial, Fig, Area } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { InstantForm } from "@/ui/InstantForm";
import { AUDIENCE_CHOICES } from "@/core/visibility";
import * as R from "@/app/_actions/records";
import { fmtDate } from "@/core/when";
import { SettingsRoom, Well, Rows, Row, LIST } from "@/modules/accounts/ui/settings/SettingsRoom";
import { ScoreExplained } from "./record/Score";
import type { RecordView } from "../queries";
import type { Components } from "../score";

export function TrustRoom({ r, live, tz, canEdit }: { r: RecordView; live?: Components; tz: string; canEdit: boolean }) {
  const score = r.score?.value ?? 0;
  const trend = [...r.scoreHistory].reverse(); // oldest first
  const first = trend[0];
  const last = trend[trend.length - 1];
  const tallies = [[r.tallies.delivered, "jobs delivered and confirmed"], [r.tallies.accepted, "jobs taken on, ever"], [r.tallies.failed, "failed"]] as const;
  return (
    <SettingsRoom id="trust" title="Trust Score" sub="Yours in one place: how it moved, who sees it, and how it is made.">
      <div className="@container grid gap-6 min-w-0">
        <div className="grid gap-6 @2xl:grid-cols-[176px_minmax(0,1fr)] @2xl:items-center">
          <div className="justify-self-center"><Dial value={score} max={100} size={164} hue="var(--color-verified-deep)" sub="out of 100" /></div>
          <div className="grid gap-5 min-w-0">
            <div className={`${LIST} grid-cols-3`}>
              {tallies.map(([v, l]) => <div key={l} className="bg-surface px-4 py-3.5 min-w-0"><Fig value={v} label={l} size={26} /></div>)}
            </div>
            {trend.length >= 2 ? (
              <div className="grid gap-2 min-w-0">
                <div className="flex items-baseline justify-between gap-3 flex-wrap text-[13px]"><span className="font-semibold text-ink-2">How it moved</span><span className="text-ink-3">{trend.length} changes</span></div>
                <Area points={trend.map((h) => h.score)} height={80} hue="var(--color-verified)" labels={trend.map((h) => fmtDate(h.at, tz))} />
                {/* the ends in words, in the body face: "29 on 28 Oct 2026" (a mono "28 Oct 2026 · 29" read as a code) */}
                <div className="flex justify-between gap-x-4 gap-y-1 flex-wrap text-[12.5px] text-ink-2">
                  <span><b className="font-semibold text-ink tabular-nums">{first!.score}</b> on {fmtDate(first!.at, tz)}</span>
                  <span><b className="font-semibold text-ink tabular-nums">{last!.score}</b> on {fmtDate(last!.at, tz)}</span>
                </div>
              </div>
            ) : <p className="text-[13px] text-ink-2">{trend.length === 1 ? "It has been worked out once so far. The chart starts with its next change." : "It has not moved yet. The first confirmed job, check or profile fact writes the first change."}</p>}
            <Link href={`/record/${r.company.handle}/history`} className="justify-self-start inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink hover:underline">Every change, with what caused it<Icon name="arrow" size={14} /></Link>
          </div>
        </div>

        <Well label="Who sees it" sub="You always see all of it, here and on your record.">
          {canEdit ? (
            // each saves as it changes, like every other choice in Settings (2026-10-23)
            <Rows>
              <Row title="Who sees the score" sub="Who reads the figure on your record.">
                <InstantForm action={R.setScoreAudienceAction} className="flex items-center gap-3 flex-wrap">
                  <Select name="audience" aria-label="Who sees the score" defaultValue={r.company.score_audience} className="w-auto min-w-[220px] max-w-full">
                    {AUDIENCE_CHOICES.filter((a) => a.value !== "nobody").map((a) => <option key={a.value} value={a.value}>{a.value === "public" ? "Everyone, signed in or not" : a.label}</option>)}
                  </Select>
                </InstantForm>
              </Row>
              <Row title="What they see" sub="The figure alone, or the figure and how it is made.">
                <InstantForm action={R.setScoreDetailAction} className="flex items-center gap-3 flex-wrap">
                  <Select name="detail" aria-label="What they see" defaultValue={r.company.score_detail} className="w-auto min-w-[220px] max-w-full">
                    <option value="full">The score and how it is made</option>
                    <option value="score">The score only</option>
                  </Select>
                </InstantForm>
              </Row>
            </Rows>
          ) : <p className="text-[13px] text-ink-2">An owner or manager of the company chooses who sees the score and how much of it.</p>}
        </Well>

        <div className="border-t border-line pt-6 min-w-0"><ScoreExplained r={r} tz={tz} own live={live} level={3} /></div>
      </div>
    </SettingsRoom>
  );
}
