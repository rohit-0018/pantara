import { Loading } from "@/components/Loading";

/* ⛔ ROUND 9V · V-F5. The root route's loading state. Every other route's is
   three lines like this one, and they all call the same component, which is
   what "one loading language everywhere" means. */
export default function HomeLoading() {
  return <Loading what="Counting what is open, what has settled and who has worked with whom" lines={4} />;
}
