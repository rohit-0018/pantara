import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: { optimizePackageImports: ["motion"] },
  /* ⛔ ROUND 21 · D1 · PGlite IS WASM AND MUST NOT BE BUNDLED. `BACKEND.md` §②
     rules it a devDependency that never ships, "loaded behind a dynamic import
     so production never resolves it" — this line is the other half of that:
     the bundler leaves it alone and Node requires it at runtime. */
  serverExternalPackages: ["@electric-sql/pglite"],

  /* ─── ROUND 31 · P2 · THE MIGRATIONS TRAVEL WITH WHATEVER SHIPS ───────────

     > # ⛔ **THE BRIEF'S PREMISE FOR THIS ROW IS FALSE ON THIS NEXT, AND IT WAS REFUTED BY DRIVING IT.**
     > *`BRIEF-31` `P2` says the tracer follows imports, that nothing imports a
     > `.sql`, and therefore "every file in that directory, and zero of them
     > traced". **Driven: with no include at all, and a standalone directory
     > moved aside so nothing was stale, all 27 travelled.***
     > ⛑ **AND THIS VERSION'S OWN DOCS SAY WHY, IN THE SENTENCE I HAD READ PAST:**
     > *"Next.js will use `@vercel/nft` to statically analyze `import`, `require`,
     > **and `fs` usage**"* — and `pg.ts` does `readdirSync(join(process.cwd(),
     > "db/migrations"))`. **Round 17: a claim about the product goes stale, and
     > that binds a brief's premise exactly as it binds a blocker.**

     ⛔ **SO WHY THIS LINE STAYS.** *What the tracer picks up by reading an `fs`
     call on a computed path is incidental, and it is precisely the kind of
     thing that stops being true when somebody refactors the path or nft
     tightens its analysis.* **Declared, the guarantee is the config's; incidental,
     it is a bundler's inference about a string.** ⚑ *Driven both ways:
     `outputFileTracingExcludes` alone ships ZERO of the 27 and `npm run travel`
     goes red on all of them — so the gate can see this fault even though the
     default no longer produces it.*

     ⛔ **AND `npm run ships` COULD NEVER HAVE SEEN IT.** *It starts the built
     product from the repo root, where `process.cwd()` happens to contain
     `db/migrations`.* **A run from the repo root proves nothing about this
     row** — the end says *a directory that contains only what the build
     produced*, and that phrasing is the assertion.

     ⚑ **`'/*'` IS EVERY ROUTE AND THAT IS DELIBERATE.** *Next's own docs: the
     keys are route globs and the values are globs from the project root. The
     migrations are not a feature of one route — every server route reaches the
     spine, and the spine runs them on first touch.*
     ⛔ **AND IT IS A DIRECTORY GLOB, NEVER A LIST.** *`BRIEF-31` `P2`: "every
     file at the moment of the build is the acceptance and a number is not" —
     `ls db/migrations/*.sql | wc -l` answered 26 when the brief was started and
     27 before it was finished. A list here is a stale fact that goes red
     because the builder beside you wrote a migration.* */
  outputFileTracingIncludes: {
    "/*": ["./db/migrations/**/*.sql"],
  },

  /* ⛔ AND A SELF-CONTAINED DIRECTORY TO PROVE IT IN. *Driven: `next.config.ts`
     declared no `output` mode and `.next/standalone` was "No such file or
     directory", so `next build` produced no directory that could be started
     away from this repo — which is the only place the fault above is visible.*
     ⚑ **`next start` from the repo root is unaffected and every existing gate
     still works**; this adds an output, it does not replace one. */
  output: "standalone",
};

export default nextConfig;
