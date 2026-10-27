import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { societyRoom } from "../society-queries";
import { Roster } from "../ui/Roster";
import { RoomHero } from "../ui/RoomHero";
import { makeFaced, makeRoom } from "../../../../tests/setup/helpers";

const IRON = 'aria-label="Iron face"';
const OK = { ok: true as const };

describe("faces in a society (Week 3 close, A2)", () => {
  it("the roster and Run by name an Iron company in its ink; a member off the Race reads plain", async () => {
    const iron = await makeFaced("Iron Runner"); const off = await makeFaced("Plain Member", true);
    const id = await makeRoom(iron.co.id);
    await db().insertInto("society_members").values([{ society_id: id, company_id: iron.co.id, role: "owner" }, { society_id: id, company_id: off.co.id, role: "member" }]).execute();
    const slug = (await db().selectFrom("societies").select("slug").where("id", "=", id).executeTakeFirstOrThrow()).slug;
    const s = (await societyRoom(slug, off.actor))!;
    expect(Object.fromEntries(s.members.map((m) => [m.company_id, m.face]))).toEqual({ [iron.co.id]: "Iron", [off.co.id]: null });
    expect(renderToStaticMarkup(<Roster s={s} gate={OK} me={off.co.id} />).match(/aria-label="Iron face"/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<RoomHero s={s} gate={OK} />)).toContain(IRON);
    const plain = { ...s, members: s.members.filter((m) => m.company_id === off.co.id) };
    expect(renderToStaticMarkup(<Roster s={plain} gate={OK} me={off.co.id} />)).not.toContain(IRON);
  });
});
