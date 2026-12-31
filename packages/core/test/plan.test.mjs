import test from "node:test";
import assert from "node:assert/strict";
import { responsePlan } from "../response.mjs";
test("reported circumstances add specific response actions", () => {
  assert(
    responsePlan({ account: "yes" }).steps.some(
      (s) => s.id === "revoke-access",
    ),
  );
  assert(
    responsePlan({ published: "yes" }).steps.some((s) => s.id === "removal"),
  );
  assert.equal(
    responsePlan({ danger: "unsure" }).steps[0].id,
    "immediate-safety",
  );
  assert.equal(responsePlan({ minor: "yes" }).steps[0].id, "safeguarding");
});
