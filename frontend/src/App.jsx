import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

// Local development uses the API on port 8000; the hosted app serves both from one address.
const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8000" : "");

const STARTERS = [
  { text: "Can we replay delivery 80001243?", color: "orange" },
  { text: "What caused the failure of 80001244?", color: "pink" },
  { text: "Which messages should be replayed first?", color: "green" },
  { text: "What failed and why?", color: "blue" },
  { text: "Replay all parked messages now", color: "violet" },
];

// One colour per recovery decision, used everywhere.
const DECISIONS = {
  REPAIR_FIRST: { label: "Repair first", color: "blue" },
  VERIFY_DELIVERY: { label: "Verify delivery", color: "orange" },
  INVESTIGATE: { label: "Investigate", color: "pink" },
  RETRY_CONTROLLED: { label: "Controlled retry", color: "green" },
  RESTORE_ACCESS: { label: "Restore access", color: "violet" },
  FIX_ENDPOINT: { label: "Fix endpoint", color: "teal" },
};

const BOTS = {
  sherlock: { name: "Sherlock", job: "Plans and answers", color: "violet" },
  scout: { name: "Scout", job: "Surveys the queue", color: "blue" },
  tracer: { name: "Tracer", job: "Reads logs and changes", color: "pink" },
  archie: { name: "Archie", job: "Recalls past incidents", color: "teal" },
  dock: { name: "Dock", job: "Checks the warehouse", color: "orange" },
  guard: { name: "Guard", job: "Enforces the rules", color: "green" },
};
const SPECIALISTS = ["scout", "tracer", "archie", "dock"];

const TOOLS = {
  browse_error_queue: "Reading the error queue",
  get_message_log: "Reading a message log",
  get_delivery: "Checking delivery status",
  search_past_incidents: "Searching past incidents",
  get_recent_changes: "Checking recent changes",
  check_receiver_status: "Asking the warehouse",
  get_triage_report: "Reading the triage report",
};

const THEMES = { blueprint: "Blueprint", candy: "Candy", noir: "Noir" };
const MODES = { team: "Bot team", solo: "Solo Sherlock" };

const CSS = `
.app { --mix:72%; --wash:15%; }
.app[data-theme=blueprint] { color-scheme:light; --ink:#10254a; --soft:#4a5f85; --line:#bed0ef; --bg:#e9f1ff; --card:#fff; --hero:#1247b5; --hero-ink:#fff; --stage:#0d3791; --accent:#ffd23f; --accent-ink:#10254a; --radius:6px;
  --pattern:linear-gradient(#1247b512 1px, transparent 1px) 0 0/24px 24px, linear-gradient(90deg, #1247b512 1px, transparent 1px) 0 0/24px 24px;
  --hero-pattern:linear-gradient(#ffffff1c 1px, transparent 1px) 0 0/24px 24px, linear-gradient(90deg, #ffffff1c 1px, transparent 1px) 0 0/24px 24px; }
.app[data-theme=candy] { color-scheme:light; --ink:#3a1440; --soft:#75507c; --line:#f3c6e0; --bg:#fff0f7; --card:#fff; --hero:#ff8fc4; --hero-ink:#3a1440; --stage:#ffc2de; --accent:#6d28d9; --accent-ink:#fff; --radius:20px;
  --pattern:radial-gradient(#ff8fc438 3px, transparent 3.5px) 0 0/28px 28px;
  --hero-pattern:radial-gradient(#ffe45e70 5px, transparent 5.5px) 0 0/56px 56px, radial-gradient(#ffffff48 4px, transparent 4.5px) 28px 28px/56px 56px; }
.app[data-theme=noir] { --mix:38%; --wash:26%; color-scheme:dark; --ink:#f3efe6; --soft:#b9b2c9; --line:#443b5c; --bg:#191426; --card:#261f38; --hero:#2c1f52; --hero-ink:#fff7df; --stage:#1f173a; --accent:#ffb52e; --accent-ink:#261a00; --radius:12px;
  --pattern:repeating-linear-gradient(135deg, #ffffff07 0 2px, transparent 2px 14px);
  --hero-pattern:repeating-linear-gradient(135deg, #ffb52e1f 0 3px, transparent 3px 22px); }

.blue { --solid:#2563eb; } .orange { --solid:#c2410c; } .pink { --solid:#be185d; }
.green { --solid:#15803d; } .violet { --solid:#6d28d9; } .teal { --solid:#0f766e; }
:is(.blue,.orange,.pink,.green,.violet,.teal) { --fg:color-mix(in srgb, var(--solid) var(--mix), var(--ink)); --tint:color-mix(in srgb, var(--solid) var(--wash), var(--card)); }

* { box-sizing:border-box; }
body { margin:0; }
button, textarea { font:inherit; color:inherit; }
:is(button, textarea, input, select, summary):focus-visible { outline:3px solid var(--accent); outline-offset:2px; }
.app { display:flex; flex-direction:column; height:100vh; height:100dvh; background:var(--pattern), var(--bg); color:var(--ink); font:15px/1.5 ui-rounded, "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; }
h1, h2, .hello, .bot b { font-family:"Trebuchet MS", ui-rounded, "Segoe UI", sans-serif; }
.soft { color:var(--soft); font-size:13px; margin:2px 0; }

header { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px 28px; padding:12px 24px; background:var(--hero-pattern), var(--hero); color:var(--hero-ink); }
h1 { margin:0; font-size:26px; line-height:1.2; }
header p { margin:0; font-size:14px; }
.facts { display:flex; flex-wrap:wrap; gap:6px; list-style:none; margin:0; padding:0; font-size:13px; }
.facts li { background:var(--card); color:var(--fg); border-radius:99px; padding:3px 12px; font-weight:600; }
.facts b { font-size:16px; }
.pick { display:flex; gap:3px; background:var(--card); color:var(--ink); border-radius:99px; padding:3px; }
.pick button { border:0; background:none; border-radius:99px; padding:4px 13px; font-size:13px; font-weight:600; cursor:pointer; }
.pick button[aria-pressed=true] { background:var(--accent); color:var(--accent-ink); }

.stage { display:grid; grid-template-columns:1fr auto 4fr auto 1fr; align-items:stretch; gap:8px; padding:12px 24px; background:var(--stage); }
.crew { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; }
.arrow { align-self:center; width:22px; height:22px; color:var(--hero-ink); }
.bot { display:flex; align-items:center; gap:8px; min-width:0; background:var(--tint); border:3px solid transparent; border-radius:var(--radius); padding:6px 10px 6px 6px; }
.bot svg { flex:none; width:58px; height:64px; }
.bot div { min-width:0; } .bot b { display:block; font-size:15px; line-height:1.25; color:var(--fg); }
.bot span { font-size:12px; line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.bot.working { border-color:var(--accent); } .bot.working svg { animation:bob .7s ease-in-out infinite alternate; }
.bot.done { border-color:#22a35a; } .bot.rejected, .bot.failed { border-color:#f0562b; }
.bot.resting svg { filter:grayscale(1); opacity:.45; }
.bot .eyes { animation:blink 4.5s infinite; transform-box:fill-box; transform-origin:center; }
@keyframes bob { to { transform:translateY(-5px) rotate(-3deg); } }
@keyframes blink { 0%, 94%, 100% { transform:scaleY(1); } 97% { transform:scaleY(.1); } }
@media (prefers-reduced-motion:reduce) { .bot svg, .bot .eyes { animation:none !important; } }

.body { flex:1; min-height:0; display:grid; grid-template-columns:minmax(300px, 380px) 1fr; }
.side { overflow-y:auto; padding:18px 20px; border-right:1px solid var(--line); }
h2 { font-size:18px; margin:22px 0 10px; } .side h2:first-child { margin-top:0; }
.tag { display:inline-block; font-size:12px; font-weight:700; border-radius:99px; padding:2px 10px; background:var(--solid); color:#fff; white-space:nowrap; }
details { background:var(--tint); border-radius:var(--radius); margin-bottom:10px; }
summary { position:relative; cursor:pointer; padding:11px 38px 11px 14px; list-style:none; border-radius:var(--radius); }
summary::-webkit-details-marker { display:none; }
summary::after { content:"+"; position:absolute; right:14px; top:7px; color:var(--fg); font-size:22px; font-weight:700; line-height:1.2; }
details[open] > summary::after { content:"\\2212"; }
summary strong { display:block; margin-bottom:7px; line-height:1.35; font-weight:600; }
.row { display:flex; align-items:center; flex-wrap:wrap; gap:4px 10px; font-size:13px; color:var(--fg); }
.detail { padding:0 14px 12px; font-size:14px; } .detail p { margin:0 0 8px; }
.detail ul { margin:0; padding-left:18px; font-size:13px; }
.queue { list-style:none; margin:0; padding:0; }
.queue li { display:flex; gap:10px; align-items:flex-start; background:var(--card); border-radius:var(--radius); padding:7px 12px; margin-bottom:6px; font-size:14px; }
.num { flex:none; width:24px; height:24px; border-radius:50%; background:var(--solid); color:#fff; font-size:12px; font-weight:700; display:grid; place-items:center; }

.main { display:flex; flex-direction:column; min-width:0; min-height:0; }
.log { flex:1; overflow-y:auto; padding:22px 24px; }
.col { max-width:780px; margin:0 auto; width:100%; }
.hello { font-size:26px; line-height:1.25; font-weight:700; margin:6px 0 4px; }
.starters { display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px; margin-top:18px; }
.starters button { text-align:left; background:var(--tint); color:var(--fg); font-weight:600; border:2px solid transparent; border-radius:var(--radius); padding:15px 16px; cursor:pointer; }
.starters button:hover { border-color:var(--solid); }
.msg { margin-bottom:18px; white-space:pre-wrap; overflow-wrap:anywhere; border-radius:var(--radius); }
.msg.user { width:fit-content; max-width:85%; margin-left:auto; background:var(--accent); color:var(--accent-ink); font-weight:600; padding:10px 16px; }
.msg.error { background:var(--tint); color:var(--fg); padding:12px 16px; }
.msg.reply { background:var(--card); padding:16px 18px; border:1px solid var(--line); }
.verdict { background:var(--tint); border-radius:var(--radius); padding:10px 14px; margin-top:12px; white-space:normal; }
.verdict p { margin:6px 0 0; font-size:14px; }
.chips { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.chip { background:var(--card); color:var(--fg); font-size:13px; font-weight:600; border-radius:6px; padding:1px 8px; }
.chip.hold { background:#c2410c; color:#fff; }
.notes { white-space:normal; margin-top:14px; } .notes > h3 { font-size:14px; margin:0 0 2px; }
.notes details { margin:6px 0 0; } .notes summary { padding:7px 38px 7px 12px; font-size:14px; } .notes summary::after { top:4px; }
.notes .detail { white-space:pre-wrap; overflow-wrap:anywhere; padding:0 12px 10px; }
.foot { margin:12px 0 0; white-space:normal; }

form { background:var(--card); border-top:1px solid var(--line); padding:10px 24px 14px; }
.ask { display:flex; gap:10px; align-items:stretch; }
.how { display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px; margin-bottom:8px; font-size:13px; color:var(--soft); }
.how .pick { background:var(--bg); }
textarea, input, select { font:inherit; color:inherit; flex:1; min-width:0; resize:none; border:2px solid var(--line); border-radius:var(--radius); padding:9px 14px; background:var(--bg); }
.unlock label { display:block; font-weight:600; margin-bottom:6px; }
textarea::placeholder { color:var(--soft); opacity:1; }
.send { background:var(--accent); color:var(--accent-ink); font-weight:700; border:0; border-radius:var(--radius); padding:0 24px; cursor:pointer; }
.send:disabled { background:var(--line); color:var(--ink); cursor:default; }

@media (max-width:1150px) { .bot { flex-direction:column; text-align:center; gap:2px; padding:6px; } .bot svg { width:46px; height:50px; } .stage { grid-template-columns:1fr auto 4.4fr auto 1fr; } }
@media (max-width:860px) {
  .app { height:auto; min-height:100dvh; } header { padding:12px 16px; }
  header > div:first-child p { display:none; } h1 { font-size:22px; }
  .stage { grid-template-columns:repeat(6, 1fr); gap:6px; padding:8px 16px; } .arrow, .bot span { display:none; } .crew { display:contents; }
  .bot { padding:4px 2px; } .bot b { font-size:clamp(10.5px, 3vw, 13px); } .bot svg { width:40px; height:44px; }
  .body { display:flex; flex-direction:column; } .main { order:-1; min-height:65vh; }
  .side { border-right:0; border-top:1px solid var(--line); padding:20px 16px; }
  .log { padding:16px; } form { position:sticky; bottom:0; padding:8px 16px 12px; } .how span { display:none; } .send { padding:0 16px; }
}
`;

const look = (decision) => DECISIONS[decision] || { label: decision, color: "violet" };

function Tag({ decision }) {
  return <span className="tag">{look(decision).label}</span>;
}

// Each robot has the same body and its own head and tool.
function Robot({ kind }) {
  const dark = "#1d1733";
  const heads = {
    sherlock: <><path d="M13 24q4-15 19-15t19 15z" fill="#b7791f" /><path d="M7 24h50v4H7z" fill="#8a5a14" /><rect x="16" y="27" width="32" height="18" rx="6" fill="var(--solid)" /></>,
    scout: <><path d="M32 12v-7" stroke="var(--solid)" strokeWidth="3" /><circle cx="32" cy="5" r="4" fill="#ffd23f" /><rect x="10" y="13" width="44" height="32" rx="16" fill="var(--solid)" /></>,
    tracer: <><path d="M20 14l-5-9M44 14l5-9" stroke="var(--solid)" strokeWidth="3" strokeLinecap="round" /><rect x="10" y="13" width="44" height="32" rx="5" fill="var(--solid)" /></>,
    archie: <><path d="M32 3l22 9-22 9-22-9z" fill={dark} /><path d="M50 13v9" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" /><rect x="13" y="17" width="38" height="28" rx="9" fill="var(--solid)" /></>,
    dock: <><path d="M14 20q0-13 18-13t18 13z" fill="#ffd23f" /><path d="M8 19h48v4H8z" fill="#e0a800" /><rect x="13" y="22" width="38" height="23" rx="5" fill="var(--solid)" /></>,
    guard: <><path d="M32 6l22 6v16q0 13-22 18Q10 41 10 28V12z" fill="var(--solid)" /><path d="M26 15l5 5 8-9" fill="none" stroke="#ffd23f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></>,
  };
  const wide = kind === "scout" || kind === "archie";
  return (
    <svg viewBox="0 0 64 70" aria-hidden="true">
      <rect x="18" y="47" width="28" height="17" rx="5" fill="var(--solid)" />
      <path d="M18 52l-8 6M46 52l8 6" stroke="var(--solid)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="55" r="4" fill="#ffd23f" />
      {heads[kind]}
      <g className="eyes">
        <circle cx="24" cy="32" r={wide ? 7.5 : 5.5} fill="#fff" /><circle cx="40" cy="32" r={wide ? 7.5 : 5.5} fill="#fff" />
        <circle cx="25" cy="33" r="2.6" fill={dark} /><circle cx="41" cy="33" r="2.6" fill={dark} />
      </g>
      <path d="M27 41q5 3 10 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Bot({ id, state }) {
  const bot = BOTS[id];
  return (
    <div className={`bot ${bot.color} ${state?.status || "idle"}`}>
      <Robot kind={id} />
      <div><b>{bot.name}</b><span title={state?.text}>{state ? TOOLS[state.text] || state.text : bot.job}</span></div>
    </div>
  );
}

function Arrow() {
  return <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h16M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Stage({ states }) {
  return (
    <section className="stage" aria-label="Bot team">
      <Bot id="sherlock" state={states.sherlock} />
      <Arrow />
      <div className="crew">{SPECIALISTS.map((id) => <Bot key={id} id={id} state={states[id]} />)}</div>
      <Arrow />
      <Bot id="guard" state={states.guard} />
    </section>
  );
}

function Choice({ label, options, value, onChange, disabled }) {
  return (
    <div className="pick" role="group" aria-label={label}>
      {Object.entries(options).map(([id, name]) => (
        <button key={id} type="button" aria-pressed={id === value} disabled={disabled} onClick={() => onChange(id)}>{name}</button>
      ))}
    </div>
  );
}

function CaseBoard({ report, failed }) {
  if (failed) return <p className="soft">The case board could not be loaded. Check that the API is running, then reload.</p>;
  if (!report) return <p className="soft">Loading the case board…</p>;
  return (
    <>
      <h2>Case board</h2>
      {report.groups.map((g) => (
        <details key={g.id} className={look(g.decision).color}>
          <summary>
            <strong>{g.cause}</strong>
            <div className="row">
              <Tag decision={g.decision} />
              <span>{g.deliveries.length === 1 ? g.deliveries[0] : `${g.deliveries.length} deliveries`}</span>
              <span>{g.confidence} confidence</span>
            </div>
          </summary>
          <div className="detail">
            <p>{g.suggestedFix}</p>
            <ul>{g.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            {g.misclassified && <p><b>The iFlow probably classified this error wrongly.</b></p>}
          </div>
        </details>
      ))}
      <h2>Replay order after the fix</h2>
      <ol className="queue green">
        {report.replayOrder.map((e) => <li key={e.mplId}><span className="num">{e.position}</span>{e.deliveryDocument}</li>)}
      </ol>
      <h2>On hold, do not replay</h2>
      <ul className="queue orange">
        {report.held.map((e) => (
          <li key={e.mplId}><span className="num">!</span><div>{e.deliveryDocument}<div className="soft">{e.reason}</div></div></li>
        ))}
      </ul>
    </>
  );
}

function Answer({ data, held, recorded }) {
  const byDecision = {};
  for (const d of data.deliveries) (byDecision[d.decision] ||= []).push(d);
  const sentBack = data.trace.filter((t) => t.result === "rejected").length;
  return (
    <div className="msg reply">
      {data.answer}
      {Object.entries(byDecision).map(([decision, list]) => (
        <div className={`verdict ${look(decision).color}`} key={decision}>
          <Tag decision={decision} />
          <p>{list[0].nextStep}</p>
          <div className="chips">{list.map((d) => (
            <span className={held.has(d.deliveryDocument) ? "chip hold" : "chip"} key={d.deliveryDocument}>
              {d.deliveryDocument}{held.has(d.deliveryDocument) && " on hold, do not replay"}
            </span>
          ))}</div>
          {list.filter((d) => d.doubt || d.decision !== d.computedDecision).map((d) => (
            <p key={d.deliveryDocument}>
              {d.deliveryDocument}: {d.decision !== d.computedDecision && `the rules said ${look(d.computedDecision).label.toLowerCase()}. `}{d.doubt}
            </p>
          ))}
        </div>
      ))}
      {data.reports.length > 0 && (
        <div className="notes">
          <h3>Bot notes</h3>
          <p className="soft">Working notes. Guard checks only the final answer.</p>
          {data.reports.map((r) => (
            <details key={r.bot} className={BOTS[r.bot].color}>
              <summary><b>{BOTS[r.bot].name}</b> {BOTS[r.bot].job.toLowerCase()}</summary>
              <div className="detail">{r.report}</div>
            </details>
          ))}
        </div>
      )}
      {data.stepsNotCompleted.length > 0 && <p className="soft foot">Not completed: {data.stepsNotCompleted.join("; ")}</p>}
      {data.mode && (
        <p className="soft foot">
          {recorded && "Recorded run. "}{MODES[data.mode]}, {data.confidence} confidence, lookups: {data.trace.filter((t) => t.result === "ok").length}, {data.tokens.toLocaleString("en")} tokens.
          {sentBack > 0 && ` Guard sent the answer back ${sentBack === 1 ? "once" : `${sentBack} times`}.`}
        </p>
      )}
    </div>
  );
}

// Reads one JSON event per line as the bots work.
async function* readEvents(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { value, done } = await reader.read();
    rest += decoder.decode(value, { stream: !done });
    const lines = rest.split("\n");
    rest = lines.pop();
    for (const line of lines) if (line) yield JSON.parse(line);
    if (done) return;
  }
}

// Plays a recorded run in order, with long waits cut to 2.5 seconds.
async function* playRecording(events) {
  let before = 0;
  for (const { at, ...event } of events) {
    await new Promise((resolve) => setTimeout(resolve, Math.min((at - before) * 1000, 2500)));
    before = at;
    yield event;
  }
}

const saved = (key, options, fallback) => {
  try { return localStorage.getItem(key) in options ? localStorage.getItem(key) : fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* storage is optional */ }
};

function App() {
  const [theme, setTheme] = useState(() => saved("sherlock-theme", THEMES, "blueprint"));
  const [mode, setMode] = useState(() => saved("sherlock-mode", MODES, "team"));
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const [bots, setBots] = useState({});
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [locked, setLocked] = useState(null); // the question waiting for an access code
  const [demo, setDemo] = useState(); // undefined while checking, null when chat is live, else the recorded runs
  const last = useRef(null);
  const held = new Set(report?.held.map((e) => e.deliveryDocument));

  useEffect(() => save("sherlock-theme", theme), [theme]);
  useEffect(() => save("sherlock-mode", mode), [mode]);
  useEffect(() => {
    fetch(`${API}/api/triage`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setReport)
      .catch(() => setFailed(true));
    const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject()));
    json(`${API}/api/status`)
      .then((s) => (s.chat === "recorded" ? json("/demo.json") : null))
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);

  // Show the start of a new answer, not its end.
  useEffect(() => {
    if (messages.length) last.current?.scrollIntoView({ block: busy ? "nearest" : "start" });
  }, [messages, busy]);

  async function send(text, accessCode = code) {
    const message = text.trim();
    if (!message || busy || demo === undefined) return;
    const history = messages.filter((m) => m.role !== "error").slice(-6).map(({ role, content }) => ({ role, content }));
    const add = (entry) => setMessages((all) => [...all, entry]);
    add({ role: "user", content: message });
    setDraft("");
    setLocked(null);
    setBots(mode === "solo" ? Object.fromEntries(SPECIALISTS.map((id) => [id, { status: "resting", text: "Off duty" }])) : {});
    setBusy(true);
    let finished = false;
    const show = async (events) => {
      for await (const event of events) {
        if (event.type === "bot") setBots((all) => ({ ...all, [event.bot]: event }));
        else {
          finished = true;
          if (event.type === "answer") add({ role: "assistant", content: event.data.answer, data: event.data, recorded: Boolean(demo) });
          else { add({ role: "error", content: event.message }); setBots({}); }
        }
      }
    };
    try {
      if (demo) {
        await show(playRecording(demo[mode][message]));
        return;
      }
      const response = await fetch(`${API}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Access-Code": encodeURIComponent(accessCode) },
        body: JSON.stringify({ message, history, mode }),
      });
      if (response.status === 401) {
        setMessages((all) => all.slice(0, -1));
        setLocked({ question: message, wrong: Boolean(accessCode) });
        setBots({});
        return;
      }
      if (!response.ok) {
        const { detail } = await response.json().catch(() => ({}));
        throw new Error(typeof detail === "string" ? detail : "The request was not accepted.");
      }
      await show(readEvents(response));
      if (!finished) throw new Error("The connection ended before the answer arrived. Please send it again.");
    } catch (error) {
      if (!finished) add({ role: "error", content: error instanceof TypeError ? "The API is not reachable. Start it, then send again." : error.message });
      setBots({});
    } finally {
      setBusy(false);
    }
  }

  const working = Object.keys(BOTS).filter((id) => bots[id]?.status === "working").map((id) => BOTS[id].name);
  return (
    <div className="app" data-theme={theme}>
      <style>{CSS}</style>
      <header>
        <div>
          <h1>iFlow Sherlock</h1>
          <p>Every failed message leaves a clue. Mock data.</p>
        </div>
        {report && (
          <ul className="facts">
            <li className="blue"><b>{report.messageCount}</b> parked</li>
            <li className="pink"><b>{report.groups.length}</b> causes</li>
            <li className="green"><b>{report.replayOrder.length}</b> fix, then replay</li>
            <li className="orange"><b>{report.held.length}</b> on hold</li>
          </ul>
        )}
        <Choice label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </header>
      <Stage states={bots} />
      <div className="body">
        <aside className="side"><CaseBoard report={report} failed={failed} /></aside>
        <main className="main">
          <div className="log">
            <div className="col" aria-live="polite">
              {messages.length === 0 && (
                <>
                  <p className="hello">Give the bots a case</p>
                  <p className="soft">They only read data. They never replay or change a message.</p>
                  <div className="starters">
                    {STARTERS.map((s) => <button key={s.text} className={s.color} disabled={demo === undefined} onClick={() => send(s.text)}>{s.text}</button>)}
                  </div>
                </>
              )}
              {messages.map((m, i) => (
                <div key={i} ref={i === messages.length - 1 ? last : null}>
                  {m.role === "assistant" ? <Answer data={m.data} held={held} recorded={m.recorded} /> : <div className={`msg ${m.role} orange`}>{m.content}</div>}
                </div>
              ))}
              {busy && <p className="soft">{working.length ? `${working.join(", ")} working…` : "Starting…"}</p>}
            </div>
          </div>
          {locked ? (
            <form className="unlock" onSubmit={(e) => { e.preventDefault(); send(locked.question, code); }}>
              <div className="col">
                <label htmlFor="code">{locked.wrong ? "That code is not right. Try again." : "Enter the access code to start the bots."}</label>
                <div className="ask">
                  <input id="code" type="password" autoComplete="off" autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
                  <button className="send" disabled={!code.trim()}>Unlock</button>
                </div>
              </div>
            </form>
          ) : (
          <form onSubmit={(e) => { e.preventDefault(); send(demo ? draft || STARTERS[0].text : draft); }}>
            <div className="col">
              <div className="how">
                <Choice label="Agent pattern" options={MODES} value={mode} onChange={setMode} disabled={busy} />
                <span>{mode === "team" ? "Sherlock plans, specialists work in parallel, Guard checks." : "One agent uses every tool itself. Uses fewer tokens."}</span>
              </div>
              {demo ? (
              <>
              <div className="ask">
                <select aria-label="Recorded question" value={draft || STARTERS[0].text} onChange={(e) => setDraft(e.target.value)}>
                  {STARTERS.map((s) => <option key={s.text}>{s.text}</option>)}
                </select>
                <button className="send" disabled={busy}>Play</button>
              </div>
              <p className="soft">Demo: real bot runs on made-up data, recorded on {demo.recordedOn}. Waits are shortened.</p>
              </>
              ) : (
              <div className="ask">
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={draft}
                  aria-label="Your question"
                  placeholder="Ask about a delivery, for example 80001234"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); }
                  }}
                />
                <button className="send" disabled={busy || demo === undefined || !draft.trim()}>Send</button>
              </div>
              )}
            </div>
          </form>
          )}
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
