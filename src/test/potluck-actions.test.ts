import { describe, expect, it } from "vitest";
import { applyAction } from "@/lib/potluck/actions";
import { starterPotluck } from "@/lib/potluck/seed";

describe("potluck actions sent to the server", () => {
  it("a guest's claim on cider is saved under their name", () => {
    const result = applyAction(starterPotluck(), {
      type: "claimItem",
      itemId: "starter-7",
      input: { guestName: "Payal", quantity: 1 },
    });
    if (!result.ok) throw new Error(result.error);
    const cider = result.potluck.items.find((item) => item.id === "starter-7");
    expect(cider?.claims.map((claim) => claim.guestName)).toEqual(["Payal"]);
  });

  it("the host's event title change is saved", () => {
    const result = applyAction(starterPotluck(), {
      type: "updateEvent",
      input: { title: "Adi's Friendsgiving", timeZone: "America/Los_Angeles" },
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.potluck.event.title).toBe("Adi's Friendsgiving");
  });
});
