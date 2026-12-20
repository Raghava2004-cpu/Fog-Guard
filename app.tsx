import React, { useState, useMemo, useEffect } from "react";
import { createRoot } from "react-dom/client";
import init, {
  isAuthorized,
  getCedarSDKVersion,
} from "@cedar-policy/cedar-wasm/web";
import { sample, simulate, clock, policy, decide, type Trip } from "./engine";
function Rail() {
  return (
    <svg className="rail" viewBox="0 0 420 205" aria-hidden="true">
      <defs>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#274568" />
          <stop offset=".56" stopColor="#95bbca" />
          <stop offset="1" stopColor="#19355a" />
        </linearGradient>
        <linearGradient id="side">
          <stop stopColor="#7795a5" />
          <stop offset="1" stopColor="#204161" />
        </linearGradient>
        <radialGradient id="beam">
          <stop stopColor="#fffacd" />
          <stop offset="1" stopColor="#ffbf55" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="420" height="205" fill="url(#mist)" />
      <circle cx="308" cy="44" r="26" fill="#f4f3de" opacity=".75" />
      {[0, 1].map((k) => (
        <g key={k} opacity={k ? 0.48 : 0.2} fill="#183350">
          {Array.from({ length: 33 }, (_, i) => {
            let x = i * 14 - 10,
              y = 52 + k * 19 + 19 * Math.sin(i * 57);
            return (
              <path key={i} d={`M${x} ${y}l-13 40h6l-13 28h40l-13 -28h6Z`} />
            );
          })}
        </g>
      ))}
      <path fill="#7898ac" d="M0 118 Q200 139 420 110V205H0Z" />
      <path fill="#18324d" d="M131 126L378 205H120Z" />
      <path
        stroke="#cee0e8"
        strokeWidth="3"
        d="M137 126L170 205M137 126L330 205"
      />
      <path
        stroke="#2b4760"
        strokeWidth="3"
        d="M374 140V12M366 25H262L290 48M345 134V45H260M315 123V62H225"
        fill="none"
      />
      <path d="M415 0L135 122" stroke="#2b4760" />
      <path d="M94 121L225 59H265V155L94 130Z" fill="url(#side)" />
      <path d="M96 124L230 120V132L96 128" fill="#ff9262" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x={103 + i * 12}
          y={118 - i * 4}
          width={4 + i * 0.5}
          height={4 + i * 2.5}
          rx="1"
          fill={i % 3 ? "#ffdd94" : "#19334d"}
        />
      ))}
      <rect x="218" y="57" width="102" height="101" rx="18" fill="#d5e3e7" />
      <rect x="224" y="72" width="90" height="41" rx="9" fill="#102941" />
      <path d="M269 72V112" stroke="#9bb0bc" strokeWidth="3" />
      <rect x="251" y="62" width="36" height="6" rx="3" fill="#ffab62" />
      <path d="M218 118H320V137H218Z" fill="#f57549" />
      <rect x="225" y="146" width="87" height="15" rx="4" fill="#102641" />
      {[235, 302].map((x) => (
        <g key={x}>
          <circle cx={x} cy="128" r="29" fill="url(#beam)" />
          <circle cx={x} cy="128" r="6" fill="#fffde6" />
        </g>
      ))}
    </svg>
  );
}
const pct = (n: number) => (n / 100).toFixed(2) + "%";
function load(): Trip {
  try {
    return JSON.parse(localStorage.getItem("fogguard1") || "null") || sample;
  } catch {
    return sample;
  }
}
function App() {
  const [s, set] = useState(load),
    [freight, mode] = useState(false),
    [panel, open] = useState(""),
    [sort, order] = useState(false),
    [hi, hindi] = useState(false),
    [parcel, count] = useState(180);
  const [weather, report] = useState(""),
    [busy, wait] = useState(false);
  const patch = (p: Partial<Trip>) => {
    if (p.vis !== undefined || p.via !== undefined) report("");
    set((prev) => ({ ...prev, ...p }));
  };
  const cities: Record<string, number[]> = {
    delhi: [28.61, 77.21],
    "new delhi": [28.61, 77.21],
    patna: [25.61, 85.14],
    jaipur: [26.91, 75.79],
    kanpur: [26.45, 80.33],
    lucknow: [26.85, 80.95],
    varanasi: [25.32, 82.97],
    agra: [27.18, 78.01],
    prayagraj: [25.44, 81.85],
  };
  const coords = cities[s.via.toLowerCase()];
  async function lookup() {
    if (!coords || busy) return;
    wait(true);
    try {
      const url =
        "https://api.open-meteo.com/v1/forecast?latitude=" +
        coords[0] +
        "&longitude=" +
        coords[1] +
        "&current=visibility&timezone=Asia%2FKolkata";
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw Error();
      const data = await r.json(),
        v = data.current.visibility,
        time = data.current.time;
      if (
        !Number.isFinite(v) ||
        v < 0 ||
        data.current_units.visibility !== "m" ||
        !(Math.abs(Date.now() - Date.parse(time + "+05:30")) < 7200000)
      )
        throw Error();
      patch({ vis: Math.min(5000, Math.round(v / 50) * 50) });
      report(
        s.via +
          " · " +
          v +
          " m · " +
          time.replace("T", " ") +
          " IST. Input rounded to 50 m, capped at 5 km.",
      );
    } catch {
      report("Weather unavailable or old. Visibility unchanged.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem("fogguard1", JSON.stringify(s));
    } catch {}
  }, [s]);
  const m = useMemo(() => simulate(s), [s]);
  const rows = m.rows.map((r, i) => ({
    ...r,
    ...decide(isAuthorized, s.age, r.missed, freight ? r.capacity - parcel : 0),
    label: freight ? "Truck " + (i + 1) : r.name,
  }));
  const first = rows[0],
    stale = s.age > 20,
    best = rows
      .filter((r) => r.allowed)
      .sort((a, b) => (sort ? a.cost - b.cost : a.time - b.time))[0];
  const buffer = m.dep - m.arrival - s.delay - s.walk,
    cut = clock(Math.ceil(m.p85)),
    width = Math.round(m.p90 - m.p10);
  const headline = stale
    ? "Refresh the delay report"
    : !best
      ? "Check later departures"
      : first === best
        ? "Keep your connection"
        : "Compare a later departure";
  const advice = stale
    ? "This report is over 20 minutes old. Confirm the delay before choosing a route."
    : best
      ? `${best.label} at ${clock(best.time)} passes the ${sort ? "lowest cost" : "earliest departure"} filter. ${freight ? "Check dispatch capacity." : "Verify the service and seats before booking."}`
      : "No option passes all checks. Look for a later departure or adjust the scenario.";
  const guide = hi
    ? `इस अनुमान में ${first.missed} बार कनेक्शन छूटा, कुल दस हज़ार में। ${stale ? "पहले देरी की नई जानकारी लें।" : best ? "विकल्प " + best.label + " का समय " + clock(best.time) + " है। उपलब्धता की पुष्टि करें।" : "कोई विकल्प सभी शर्तों को पूरा नहीं करता।"}`
    : `In 10,000 simulations, ${first.missed.toLocaleString("en-US")} missed the first departure. ${advice}`;
  const ranges = [
    ["delay", "Reported delay", 180, "min"],
    ["walk", freight ? "Handling time" : "Platform transfer", 60, "min"],
    ["age", "Report age", 90, "min"],
    ["vis", "Visibility", 5000, "m"],
  ] as const;
  function reset() {
    report("");
    set(sample);
    mode(false);
    order(false);
    count(180);
    hindi(false);
  }
  function edit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    let data = new FormData(e.currentTarget),
      str = (k: string) => String(data.get(k)).trim();
    const routes = s.routes.map((r, i) => ({
      ...r,
      name: str("n" + i),
      extra: i ? +str("e" + i) : 0,
      cost: i ? +str("c" + i) : 0,
    }));
    if (
      !str("from") ||
      !str("to") ||
      !str("via") ||
      routes.some((r) => !r.name) ||
      routes[1].extra >= routes[2].extra
    )
      return alert(
        "Enter all names and put later departures in increasing order.",
      );
    patch({
      from: str("from"),
      to: str("to"),
      via: str("via"),
      arr: str("arr"),
      dep: str("dep"),
      routes,
    });
    open("");
  }
  return (
    <>
      <header>
        <nav>
          <strong className="logo">
            <svg width="36" height="36" viewBox="0 0 36 36">
              <rect width="36" height="36" rx="11" fill="#315cec" />
              <path
                d="M7 12h22M11 18h14M15 24h6"
                stroke="white"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            FogGuard
          </strong>
          <div className="tabs">
            {["Passenger", "Logistics"].map((t, i) => (
              <button
                key={i}
                className={freight === !!i ? "on" : ""}
                onClick={() => mode(!!i)}
              >
                {t}
              </button>
            ))}
          </div>
          <button className="plain" onClick={() => open("aws")}>
            AWS Cedar ↗
          </button>
        </nav>
      </header>
      <main>
        <section className="heading flex">
          <div>
            <div className="eyebrow">
              WINTER MODE &nbsp; / &nbsp;{" "}
              {freight ? "FREIGHT SCENARIO" : "TWO-LEG JOURNEY"} &nbsp; · &nbsp;
              IST
            </div>
            <h1>
              {s.from} <em>→</em> {s.via} <em>→</em> {s.to}
            </h1>
            <small>
              At {s.via} &nbsp; · &nbsp; Scheduled arrival {s.arr} &nbsp; ·
              &nbsp; Departure {clock(m.dep)}
            </small>
          </div>
          <div className="buttons">
            <button disabled={busy} onClick={reset}>
              Reset
            </button>
            <button
              className="blue"
              disabled={busy}
              onClick={() => open("edit")}
            >
              Edit journey
            </button>
          </div>
        </section>
        <div className="grid">
          <div className="left">
            <section className="hero">
              <Rail />
              <div className="fade" />
              <div className="copy">
                <div className="eyebrow">
                  {freight ? "MISSED DISPATCH" : "MISSED CONNECTION"} ·
                  SIMULATION
                </div>
                <div className="number">
                  {pct(first.missed)}{" "}
                  <span>
                    {stale
                      ? "STALE DATA"
                      : first.missed > 5000
                        ? "HIGH RISK"
                        : first.missed > 1500
                          ? "AT RISK"
                          : "LOWER RISK"}
                  </span>
                </div>
                <h2>{headline}</h2>
                <div className="sub">
                  Simple buffer {buffer > 0 ? "+" : ""}
                  {buffer} min &nbsp; · &nbsp; Central 80% spans {width} min
                </div>
              </div>
            </section>
            <section className="card chart">
              <div className="flex">
                <h2>Ready to {freight ? "dispatch" : "board"}</h2>
                <small>10,000 trials</small>
              </div>
              <div
                className="plot"
                aria-label="Histogram of times ready to connect"
              >
                {m.bins.map((v, i) => (
                  <div
                    key={i}
                    title={
                      clock(m.start + ((m.end - m.start) * i) / 42) +
                      " · " +
                      v +
                      " trials"
                    }
                    style={{
                      height: (100 * v) / Math.max(...m.bins) + "%",
                      background:
                        m.start + ((m.end - m.start) * (i + 0.5)) / 42 <= m.dep
                          ? "#4b72ed"
                          : "#fa9463",
                    }}
                  />
                ))}
                <b
                  style={{
                    left: (100 * (m.dep - m.start)) / (m.end - m.start) + "%",
                  }}
                >
                  <span
                    style={{
                      transform:
                        m.dep - m.start < (m.end - m.start) * 0.25
                          ? "none"
                          : m.dep - m.start > (m.end - m.start) * 0.75
                            ? "translateX(-100%)"
                            : "translateX(-50%)",
                    }}
                  >
                    {clock(m.dep)} dep.
                  </span>
                </b>
              </div>
              <div className="flex">
                <small>{clock(m.start)}</small>
                <small>Median {clock(m.median)}</small>
                <small>{clock(m.end)}</small>
              </div>
              <p>
                For 85% of trials to make it, depart at <strong>{cut}</strong>{" "}
                or later.
              </p>
            </section>
          </div>
          <section className="card controls">
            <div className="flex">
              <h2>Journey conditions</h2>
              <button className="plain" onClick={() => open("model")}>
                Model ↗
              </button>
            </div>
            <div className="presets">
              <button
                disabled={busy}
                onClick={() => patch({ vis: 4000, delay: 8, age: 2 })}
              >
                Clear
              </button>
              <button
                disabled={busy}
                onClick={() => patch({ vis: 250, delay: 32, age: 5 })}
              >
                Dense fog
              </button>
              <button onClick={() => patch({ age: 45 })}>Signal lost</button>
            </div>
            {ranges.map(([key, label, max, unit]) => (
              <label className="slider" key={key}>
                <div className="flex">
                  {label}
                  <strong>
                    {s[key]} {unit}
                  </strong>
                </div>
                <input
                  disabled={key === "vis" && busy}
                  aria-label={label}
                  type="range"
                  value={s[key]}
                  min={key === "walk" ? 1 : 0}
                  max={max}
                  step={key === "vis" ? 50 : 1}
                  onChange={(e) => patch({ [key]: +e.target.value })}
                />
              </label>
            ))}
            {coords && (
              <div className="weather">
                <button disabled={busy} className="plain" onClick={lookup}>
                  {busy ? "Checking…" : "Use " + s.via + " visibility"}
                </button>{" "}
                ·{" "}
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open-Meteo
                </a>
                {weather && <small>{weather}</small>}
              </div>
            )}
            {freight && (
              <label>
                Parcels in batch{" "}
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={parcel}
                  onChange={(e) =>
                    count(
                      Math.max(1, Math.min(2000, Math.floor(+e.target.value))),
                    )
                  }
                />
              </label>
            )}
            <div className={"note " + (stale ? "warn" : "")}>
              {stale
                ? "Report expired · Recommendations paused"
                : "Scenario inputs · No live railway feed"}
            </div>
          </section>
        </div>
        <section className="card options">
          <div className="flex">
            <h2>{freight ? "Dispatch options" : "Connection options"}</h2>
            <div className="tabs">
              <button
                className={!sort ? "on" : ""}
                onClick={() => order(false)}
              >
                Earliest
              </button>
              <button className={sort ? "on" : ""} onClick={() => order(true)}>
                Lowest cost
              </button>
            </div>
          </div>
          <p role="status">{advice}</p>
          <div className="routes">
            {rows.map((r, i) => (
              <article key={i} className={r === best ? "selected" : ""}>
                <div className="flex">
                  <strong>{r.label}</strong>
                  <span>
                    {r === best ? "BEST FIT" : !r.allowed ? "HELD" : "ELIGIBLE"}
                  </span>
                </div>
                <b>{clock(r.time)}</b> &nbsp;{" "}
                {r.cost ? "+₹" + r.cost : "Original"}{" "}
                {freight && " · " + r.capacity + " slots"}
                <div className="flex">
                  <small>{pct(r.missed)} miss risk</small>
                  <small>
                    {stale
                      ? "Stale report"
                      : freight && parcel > r.capacity
                        ? "Too few slots"
                        : r.allowed
                          ? "Cedar allows"
                          : "Above 15%"}
                  </small>
                </div>
              </article>
            ))}
          </div>
          <div className="flex footer">
            <small>Example services and fares · Verify before travelling</small>
            <div className="buttons">
              <button onClick={() => open("guide")}>Briefing / हिन्दी</button>
              <button onClick={() => open("aws")}>Decision log ↗</button>
            </div>
          </div>
        </section>
      </main>
      {panel && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <section role="dialog" aria-modal="true" className="modal card">
            <div className="flex">
              <h2>
                {
                  {
                    edit: "Edit journey",
                    aws: "AWS Cedar · Decision log",
                    model: "Inside the simulation",
                    guide: "Journey briefing",
                  }[panel]
                }
              </h2>
              <button onClick={() => open("")} aria-label="Close">
                ×
              </button>
            </div>
            {panel === "edit" && (
              <form onSubmit={edit}>
                <p>
                  Enter your two legs. An earlier departure clock time means the
                  next day.
                </p>
                <div className="fields">
                  {(["from", "via", "to", "arr", "dep"] as const).map(
                    (k, i) => (
                      <label key={k}>
                        {
                          [
                            "Origin",
                            "Transfer",
                            "Destination",
                            "Arrival",
                            "Departure",
                          ][i]
                        }
                        <input
                          name={k}
                          defaultValue={s[k]}
                          required
                          maxLength={22}
                          type={i < 3 ? "text" : "time"}
                        />
                      </label>
                    ),
                  )}
                </div>
                <p>
                  Later options use minutes after the original and extra rupees.
                  Replace sample services for a new route.
                </p>
                {s.routes.map((r, i) => (
                  <div className="fields" key={i}>
                    <label>
                      Service {i + 1}
                      <input
                        name={"n" + i}
                        defaultValue={r.name}
                        required
                        maxLength={23}
                      />
                    </label>
                    {i > 0 && (
                      <>
                        <label>
                          + minutes
                          <input
                            type="number"
                            min="1"
                            max="1440"
                            required
                            name={"e" + i}
                            defaultValue={r.extra}
                          />
                        </label>
                        <label>
                          + ₹
                          <input
                            type="number"
                            min="0"
                            max="99999"
                            required
                            name={"c" + i}
                            defaultValue={r.cost}
                          />
                        </label>
                      </>
                    )}
                  </div>
                ))}
                <button className="blue">Recalculate</button>
              </form>
            )}
            {panel === "aws" && (
              <>
                <p>
                  AWS open source · Cedar SDK {getCedarSDKVersion()} runs
                  locally in WebAssembly. Each option needs permission before it
                  can be recommended.
                </p>
                <pre>{policy}</pre>
                {rows.map((r, i) => (
                  <p key={i}>
                    <b>
                      {r.label} · {r.allowed ? "ALLOW" : "DENY"}
                    </b>
                    <br />
                    {r.missed} misses / 10,000 · {s.age} min old{" "}
                    {freight &&
                      " · " + r.context.spareCapacity + " spare slots"}
                  </p>
                ))}
                <small>
                  Passenger mode does not check seat availability. Spare
                  capacity is set to zero.
                </small>
              </>
            )}
            {panel === "model" && (
              <>
                <p>
                  Each trial starts from the scheduled arrival plus the entered
                  delay. Low visibility adds up to 10 minutes of expected delay.
                  Older reports widen the uncertainty.
                </p>
                <p>
                  We add a variable transfer time and compare the result to each
                  fixed departure. Middle 80% of ready times here:{" "}
                  {clock(m.p10)} – {clock(m.p90)}.
                </p>
                <p>
                  Minutes of uncertainty and the 15% risk limit are design
                  assumptions. No historical calibration, live updates or ticket
                  availability. The report age is a manual scenario input.
                </p>
                <p>
                  In Logistics, the whole batch must fit a single truck. The
                  same timing model is used.
                </p>
              </>
            )}
            {panel === "guide" && (
              <>
                <p lang={hi ? "hi" : "en"}>{guide}</p>
                <div className="buttons">
                  <button onClick={() => hindi(!hi)}>
                    {hi ? "English" : "हिन्दी"}
                  </button>
                  <button
                    onClick={() => {
                      if (!window.speechSynthesis)
                        return alert("Voice unavailable");
                      speechSynthesis.cancel();
                      const msg = new SpeechSynthesisUtterance(guide);
                      msg.lang = hi ? "hi-IN" : "en-IN";
                      msg.onerror = () =>
                        alert("Voice unavailable on this device");
                      speechSynthesis.speak(msg);
                    }}
                  >
                    Read aloud
                  </button>
                </div>
                <p>Rule-based summary · Audio depends on installed voices.</p>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
init({
  module_or_path: Uint8Array.from(atob((window as any).engine), (c) =>
    c.charCodeAt(0),
  ),
})
  .then(() => createRoot(document.getElementById("root")!).render(<App />))
  .catch(
    () =>
      (document.getElementById("root")!.textContent =
        "Cedar unavailable. Open in current Chrome or Edge."),
  );
