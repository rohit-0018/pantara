import { env } from "@/core/env";
import { Room, Display, Lead, Card } from "@/ui/prim";

export const metadata = { title: "Help" };

const COMMON = [
  ["I never got the code", "Codes arrive within a minute and last ten. Press \"Send a new code\" on the confirm page; check the address shown there is right."],
  ["I cannot post or accept", "Acting needs a confirmed email address. The top bar tells you when it is not."],
  ["Somebody signed in that was not me", "Settings → Sessions: end that device, then change your password. Changing it signs every other device out."],
  ["A page showed a code like PT-XXXXXX", "That is a fault reference. Quote it when you reach us and we can find exactly what happened."],
];

export default function Help() {
  return (
    <div className="grid gap-6 pt-2 max-w-[760px] mx-auto">
      <Room>
        <Display>Help</Display>
        <Lead className="mt-3">The things that go wrong most often, and a person at the end of it.</Lead>
        <div className="grid gap-3 mt-6">
          {COMMON.map(([q, a]) => (<Card key={q} tone="sunk"><div className="font-semibold">{q}</div><p className="text-[13.5px] text-ink-2 mt-1">{a}</p></Card>))}
        </div>
      </Room>
      <Room tone="soft">
        <div className="font-semibold">Reach a person</div>
        <p className="text-[14px] text-ink-2 mt-1">Write to <a className="underline" href={`mailto:${env().SUPPORT_EMAIL}`}>{env().SUPPORT_EMAIL}</a>. You get a reference back, and you can follow it from Settings once tickets are live.</p>
      </Room>
    </div>
  );
}
