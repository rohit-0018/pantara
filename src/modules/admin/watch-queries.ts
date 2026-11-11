// What an operator watches for work leaving Pantara (Take-Rate §8 "anti-circumvention": prices far below the market are flagged; watched:
// withdrawals after people asked, pairs whose work stops). Computed from stored rows on each visit; nothing here is a verdict, only a lead.
import { sql } from "kysely";
import { db } from "@/core/db/client";

/** A price this far under its field's lower quartile of settled work is flagged: below 40% of p25. */
export const BELOW_MARKET = 0.4;
/** A pair that settled at least this much work together and then went quiet for 60 days. */
export const QUIET_PAIR = { jobs: 2, days: 60 } as const;

/** A competition closed this long with entries in and no winner picked: an operator asks the poster to pick (0081). */
export const UNPICKED_DAYS = 14;

export async function watchList() {
  const [cheap, quiet, withdrew, unpicked] = await Promise.all([
    sql<{ code: string; title: string; price: string; currency: string; name: string; handle: string; p25: number; n: number }>`
      with t as (select field_id, currency, count(*)::int as n, percentile_cont(0.25) within group (order by price) as p25 from jobs
        where state in ('confirmed', 'paid') and not demo and coalesce(confirmed_at, paid_at) > now() - interval '365 days' group by field_id, currency)
      select j.code, j.title, j.price::text, j.currency, c.name, c.handle, t.p25, t.n from jobs j join t on t.field_id = j.field_id and t.currency = j.currency
      join companies c on c.id = j.company_id
      where j.state = 'open' and not j.demo and j.field_id <> 'CP' and t.n >= 3 and j.price < t.p25 * ${BELOW_MARKET}
      order by j.posted_at desc limit 50`.execute(db()),
    sql<{ a: string; b: string; n: number; last: Date }>`
      select p.name as a, h.name as b, s.n, s.last from (
        select company_id, holder_company_id, count(*)::int as n, max(coalesce(confirmed_at, paid_at)) as last from jobs
        where state in ('confirmed', 'paid') and holder_company_id is not null and not demo group by company_id, holder_company_id) s
      join companies p on p.id = s.company_id join companies h on h.id = s.holder_company_id
      where s.n >= ${QUIET_PAIR.jobs} and s.last < now() - make_interval(days => ${QUIET_PAIR.days})
        and not exists (select 1 from jobs x where x.posted_at > s.last and ((x.company_id = s.company_id and x.holder_company_id = s.holder_company_id)
          or (x.company_id = s.company_id and exists (select 1 from job_invitations ji where ji.job_id = x.id and ji.company_id = s.holder_company_id))))
      order by s.n desc, s.last limit 50`.execute(db()),
    sql<{ name: string; handle: string; n: number }>`
      select c.name, c.handle, count(*)::int as n from jobs j join companies c on c.id = j.company_id
      where j.state = 'withdrawn' and not j.demo and coalesce(j.posted_at, j.created_at) > now() - interval '90 days'
        and (exists (select 1 from job_questions q where q.job_id = j.id) or exists (select 1 from counter_offers o where o.job_id = j.id) or exists (select 1 from job_looks l where l.job_id = j.id and l.company_id <> j.company_id))
      group by c.name, c.handle having count(*) >= 2 order by n desc limit 50`.execute(db()),
    sql<{ code: string; title: string; name: string; handle: string; deadline: Date; n: number }>`
      select j.code, j.title, c.name, c.handle, j.deadline, (select count(*)::int from competition_entries e where e.job_id = j.id and e.state = 'in') as n
      from jobs j join companies c on c.id = j.company_id
      where j.kind = 'competition' and j.state = 'open' and not j.demo and j.deadline < now() - make_interval(days => ${UNPICKED_DAYS})
        and exists (select 1 from competition_entries e where e.job_id = j.id and e.state = 'in')
      order by j.deadline limit 50`.execute(db()),
  ]);
  return {
    cheap: cheap.rows.map((r) => ({ ...r, price: BigInt(r.price), p25: BigInt(Math.round(Number(r.p25))), n: Number(r.n) })),
    quiet: quiet.rows.map((r) => ({ ...r, n: Number(r.n) })),
    withdrew: withdrew.rows.map((r) => ({ ...r, n: Number(r.n) })),
    unpicked: unpicked.rows.map((r) => ({ ...r, n: Number(r.n) })),
  };
}
