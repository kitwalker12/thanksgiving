import { describe, expect, it } from "vitest";
import { addGuestItem, addHostItem, claimItem, releaseClaim, updateEvent, updateItem } from "@/lib/potluck/rules";
import { starterPotluck } from "@/lib/potluck/seed";
import type { Potluck } from "@/lib/potluck/types";

function ok(result: ReturnType<typeof claimItem>): Potluck {
  if (!result.ok) throw new Error(result.error);
  return result.potluck;
}

const cider = (p: Potluck) => {
  const item = p.items.find((entry) => entry.name === "Apple cider");
  if (!item) throw new Error("missing cider");
  return item;
};

describe("potluck rules", () => {
  it("needs a name to claim a dish", () => {
    const p = starterPotluck();
    const result = claimItem(p, cider(p).id, { guestName: "  " });
    expect(result.ok).toBe(false);
  });

  it("lets the same name claim a second dish", () => {
    let p = starterPotluck();
    p = ok(claimItem(p, cider(p).id, { guestName: "Payal" }));
    const pie = p.items.find((entry) => entry.name === "Pumpkin pie");
    p = ok(claimItem(p, pie!.id, { guestName: "payal " }));
    const mine = p.items.flatMap((item) => item.claims).filter((claim) => claim.guestName.toLowerCase() === "payal");
    expect(mine).toHaveLength(2);
  });

  it("won't let people claim more spots than the host asked for", () => {
    let p = starterPotluck();
    p = ok(claimItem(p, cider(p).id, { guestName: "Adi", quantity: 2 }));
    const result = claimItem(p, cider(p).id, { guestName: "Sam" });
    expect(result).toEqual({ ok: false, error: "Someone just claimed the last spot." });
  });

  it("only lets a guest take back their own signup", () => {
    let p = starterPotluck();
    p = ok(claimItem(p, cider(p).id, { guestName: "Adi" }));
    const claimId = cider(p).claims[0]!.id;
    expect(releaseClaim(p, claimId, { guestName: "Sam" }).ok).toBe(false);
    p = ok(releaseClaim(p, claimId, { guestName: "ADI" }));
    expect(cider(p).claims).toHaveLength(0);
  });

  it("lets the host remove anyone's signup", () => {
    let p = starterPotluck();
    p = ok(claimItem(p, cider(p).id, { guestName: "Adi" }));
    p = ok(releaseClaim(p, cider(p).claims[0]!.id, { host: true }));
    expect(cider(p).claims).toHaveLength(0);
  });

  it("a guest's own dish is claimed by them and disappears when they take it back", () => {
    let p = starterPotluck();
    p = ok(addGuestItem(p, { name: "Pecan pie", category: "dessert", guestName: "Jordan" }));
    const pecan = p.items.find((item) => item.name === "Pecan pie")!;
    expect(pecan.source).toBe("guest");
    expect(pecan.claims[0]?.guestName).toBe("Jordan");
    p = ok(releaseClaim(p, pecan.claims[0]!.id, { guestName: "Jordan" }));
    expect(p.items.some((item) => item.name === "Pecan pie")).toBe(false);
  });

  it("host dishes need between 1 and 12 spots", () => {
    const p = starterPotluck();
    expect(addHostItem(p, { name: "Rolls", category: "side", needed: 0 }).ok).toBe(false);
    expect(addHostItem(p, { name: "Rolls", category: "side", needed: 13 }).ok).toBe(false);
    expect(addHostItem(p, { name: "Rolls", category: "side", needed: 12 }).ok).toBe(true);
  });

  it("host can't shrink a dish below what's already claimed", () => {
    let p = starterPotluck();
    p = ok(claimItem(p, cider(p).id, { guestName: "Adi", quantity: 2 }));
    const result = updateItem(p, cider(p).id, { name: "Apple cider", category: "drink", needed: 1 });
    expect(result.ok).toBe(false);
  });

  it("saves the hero title, time and place", () => {
    const p = ok(
      updateEvent(starterPotluck(), {
        title: "Payal & Adi's Friendsgiving",
        date: "2026-11-26",
        startTime: "17:00",
        endTime: "21:00",
        timeZone: "America/Los_Angeles",
        placeName: "Our place",
        placeAddress: "1 Main St",
      }),
    );
    expect(p.event.title).toBe("Payal & Adi's Friendsgiving");
    expect(p.event.startsAt).toBe("2026-11-27T01:00:00.000Z");
    expect(p.event.placeName).toBe("Our place");
  });

  it("rejects an end time before the start", () => {
    const result = updateEvent(starterPotluck(), {
      title: "Friendsgiving",
      date: "2026-11-26",
      startTime: "17:00",
      endTime: "16:00",
      timeZone: "America/Los_Angeles",
    });
    expect(result.ok).toBe(false);
  });
});
