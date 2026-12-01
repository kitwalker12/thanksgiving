/**
 * Every change to the potluck, as plain data, so it can be sent to the server
 * and applied there against the latest saved potluck.
 */
import {
  addGuestItem,
  addHostItem,
  claimItem,
  deleteItem,
  releaseClaim,
  updateEvent,
  updateItem,
  type EventInput,
  type ItemInput,
  type Result,
} from "./rules";
import type { Potluck } from "./types";

export type PotluckAction =
  | { type: "updateEvent"; input: EventInput }
  | { type: "addHostItem"; input: ItemInput }
  | { type: "addGuestItem"; input: ItemInput & { guestName: unknown } }
  | { type: "updateItem"; itemId: string; input: ItemInput }
  | { type: "deleteItem"; itemId: string }
  | { type: "claimItem"; itemId: string; input: { guestName: unknown; quantity?: unknown; note?: unknown } }
  | { type: "releaseClaim"; claimId: string; by: { host: true } | { guestName: string } };

export function applyAction(state: Potluck, action: PotluckAction): Result {
  switch (action.type) {
    case "updateEvent":
      return updateEvent(state, action.input);
    case "addHostItem":
      return addHostItem(state, action.input);
    case "addGuestItem":
      return addGuestItem(state, action.input);
    case "updateItem":
      return updateItem(state, action.itemId, action.input);
    case "deleteItem":
      return deleteItem(state, action.itemId);
    case "claimItem":
      return claimItem(state, action.itemId, action.input);
    case "releaseClaim":
      return releaseClaim(state, action.claimId, action.by);
  }
}
