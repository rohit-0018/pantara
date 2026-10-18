// The current terms, read through ONE cache (26 Q-14): the act gate's material version and the frame's / /promises' newest versions
// expire together, so the gate never demands a version the page does not show yet. Off under tests like every ttlCache.
import { db } from "./db/client";
import { ttlCache, ttlForget } from "./ttl-cache";

const KEY = "terms:now";
const read = async () => {
  const newest = (kind: "terms" | "data_policy") => db().selectFrom("terms_versions").selectAll().where("kind", "=", kind).orderBy("published_at", "desc").limit(1).executeTakeFirst();
  const [terms, data_policy, material] = await Promise.all([newest("terms"), newest("data_policy"),
    db().selectFrom("terms_versions").select(["id", "published_at"]).where("kind", "=", "terms").where("material", "=", true).orderBy("published_at", "desc").limit(1).executeTakeFirst()]);
  return { terms: terms ?? null, data_policy: data_policy ?? null, material: material ? { id: material.id, at: material.published_at } : null };
};

/** The newest terms and data policy and the newest material terms version, kept 30 s so a newly published version bites within a minute. */
export const termsNow = () => ttlCache(KEY, read, 30_000);
/** Forget the cached read: accepting terms, publishing a version, or a test that inserts one. */
export const forgetTerms = () => ttlForget(KEY);
