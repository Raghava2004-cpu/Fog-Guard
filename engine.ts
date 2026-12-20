export const policy = `permit(
  principal == App::"FogGuard",
  action == Action::"recommend",
  resource
) when {
  context.ageMinutes <= 20 &&
  context.missed <= 1500 &&
  context.spareCapacity >= 0
};`;
export function decide(
  authorize: any,
  age: number,
  missed: number,
  spare: number,
) {
  const context = { ageMinutes: age, missed, spareCapacity: spare };
  const response = authorize({
    principal: { type: "App", id: "FogGuard" },
    action: { type: "Action", id: "recommend" },
    resource: { type: "Connection", id: "candidate" },
    context,
    policies: { staticPolicies: policy },
    entities: [],
  });
  if (
    response.type !== "success" ||
    response.response.diagnostics.errors.length
  )
    throw Error("Cedar failed to evaluate");
  return { context, allowed: response.response.decision === "allow" };
}
export const sample = {
  from: "Patna",
  via: "Delhi",
  to: "Jaipur",
  arr: "18:10",
  dep: "19:00",
  delay: 32,
  walk: 14,
  age: 5,
  vis: 250,
  units: 180,
  routes: [
    { name: "Evening Express", extra: 0, cost: 0, capacity: 300 },
    { name: "Intercity", extra: 35, cost: 240, capacity: 120 },
    { name: "Night Mail", extra: 85, cost: 110, capacity: 450 },
  ],
};
export type Trip = typeof sample;
export function mins(t: string) {
  let [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
export function clock(t: number) {
  t = Math.round(t);
  const d = Math.floor(t / 1440);
  return (
    [Math.floor(t / 60) % 24, t % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":") + (d ? " +" + d + "d" : "")
  );
}
export function simulate(s: Trip) {
  let seed = 37;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const normal = () =>
    Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  let arrival = mins(s.arr),
    dep = mins(s.dep);
  if (dep < arrival) dep += 1440;
  const fog = Math.max(0, 1 - s.vis / 1500),
    sigma = 3 + 6 * fog + 0.45 * s.age;
  const ready = Array.from({ length: 10000 }, () => {
    const delay = Math.max(0, s.delay + 10 * fog + sigma * normal());
    const walk = Math.max(1, s.walk + Math.max(1, 0.15 * s.walk) * normal());
    return arrival + delay + walk;
  }).sort((a, b) => a - b);
  const bins = Array(42).fill(0);
  const start = Math.floor(Math.min(ready[20], dep - 3)),
    end = Math.ceil(Math.max(ready[9980], dep + 3));
  for (const t of ready)
    bins[
      Math.min(41, Math.max(0, Math.floor(((t - start) / (end - start)) * 42)))
    ]++;
  return {
    arrival,
    dep,
    bins,
    start,
    end,
    p10: ready[999],
    median: ready[4999],
    p90: ready[8999],
    p85: ready[8499],
    rows: s.routes
      .map((r) => ({
        ...r,
        time: dep + r.extra,
        missed: ready.filter((t) => t > dep + r.extra).length,
      }))
      .sort((a, b) => a.time - b.time),
  };
}
