import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { simulate, sample, decide, clock } from "./engine.ts";
const { isAuthorized } = createRequire(import.meta.url)(
  "@cedar-policy/cedar-wasm/nodejs",
);
const x = simulate(sample),
  old = simulate({ ...sample, age: 45 });
assert.equal(
  x.bins.reduce((a, b) => a + b),
  10000,
);
assert.deepEqual(x, simulate(sample));
assert(old.p90 - old.p10 > x.p90 - x.p10);
assert(x.rows[0].missed > x.rows[1].missed);
assert(simulate({ ...sample, delay: 0, vis: 5000 }).rows[0].missed < 1500);
assert.equal(
  clock(simulate({ ...sample, arr: "23:50", dep: "00:15" }).dep),
  "00:15 +1d",
);
assert.equal(decide(isAuthorized, 20, 1500, 0).allowed, true);
for (const [a, b, c] of [
  [21, 0, 0],
  [1, 1501, 0],
  [5, 25, -1],
])
  assert.equal(decide(isAuthorized, a, b, c).allowed, false);
console.log(
  "PASS",
  x.rows.map((r) => r.missed),
  clock(x.p85),
);
