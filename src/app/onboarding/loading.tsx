import { Loading } from "@/components/Loading";

/* ⛔ ROUND 10 · §AN3 · ONE LOADING COMPONENT, AND ONE PROP.
   The sentence used to live here, one string per file — twenty-one files each
   holding a fact the component could look up. `slug` resolves the route's
   name, its hue and what it is fetching from `SURFACES`, so this file states
   which route it is and nothing else. */
export default function TabLoading() {
  return <Loading slug="onboarding" />;
}
