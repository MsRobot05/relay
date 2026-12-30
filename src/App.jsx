import { useEffect, useState } from "react";
import CameraCounter from "./CameraCounter";
import { saveMe, getSquad, cheer, myId, inviteLink, thisWeek } from "./squad";
import "./extra.css";
import { startBeat, stopBeat, repNote, celebrate, onBeat, unlock, duck } from "./beat";
const QUESTIONS = [
  { key: "level", text: "How active are you now?", options: ["Not at all", "A little", "Fairly active"] },
  { key: "time", text: "How much time today?", options: ["5 min", "10 min", "20 min"] },
  { key: "gear", text: "What do you have?", options: ["Just my body", "A chair"] },
  { key: "goal", text: "What do you want?", options: ["Build a habit", "Get stronger", "Have fun with friends"] },
];
const BASE = { "Not at all": 8, "A little": 12, "Fairly active": 18 };
const TIME = { "5 min": 1, "10 min": 1.5, "20 min": 2 };
// Each goal changes the size of the daily target
const GOAL_FACTOR = { "Build a habit": 0.8, "Get stronger": 1.25, "Have fun with friends": 1 };
const WEEK_GOAL = 300;
// Each squad member's part of the route gets its own colour
const LEG_COLORS = ["#B7FF00", "#F4F7F2", "#A4AEA5", "#5F8500"];
const STAMPS = {
  Park: ["🌳", "First stretch done, together."],
  Bridge: ["🌉", "Over the bridge. Nobody crossed alone."],
  Summit: ["⛰️", "You reached the top as a squad."],
};
const STOPS = [{ at: 0, name: "Start" }, { at: 100, name: "Park" }, { at: 200, name: "Bridge" }, { at: 300, name: "Summit" }];
const DEMO = [{ id: "d1", name: "Mia (demo)", reps: 45 }, { id: "d2", name: "Kabir (demo)", reps: 30 }];

const today = () => new Date().toLocaleDateString("en-CA");
const dayAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString("en-CA"); };

const MOVES = {
  "Squats": ["Stand with feet about shoulder-width apart.", "Sit back and down, as if into a chair. Go only as low as is comfortable.", "Push through your feet to stand up."],
  "Wall push-ups": ["Place your hands on a clear wall.", "Bend your elbows to bring your chest closer.", "Push back to the start."],
  "Knee raises": ["Stand tall. Hold a wall if you like.", "Lift one knee to a comfortable height.", "Lower it and switch legs."],
};

function load(k, fallback) {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
}
function store(k, value) {
  try { localStorage.setItem(k, JSON.stringify(value)); } catch { /* works without saving */ }
}
function say(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(text);
  voice.pitch = 1.15;
  voice.rate = 1.05;
  duck(true);
  voice.onend = voice.onerror = () => duck(false);
  speechSynthesis.speak(voice);
}

function Onboarding({ onDone }) {
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState({});
  const ready = name.trim() && QUESTIONS.every((q) => answers[q.key]);
  return (
    <>
      <h1>Every rep moves your squad forward.</h1>
      <input placeholder="Your nickname" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
      {QUESTIONS.map((q) => (
        <div className="card" key={q.key}>
          <p>{q.text}</p>
          {q.options.map((o) => (
            <button key={o} className={answers[q.key] === o ? "pill on" : "pill"}
              onClick={() => setAnswers({ ...answers, [q.key]: o })}>{o}</button>
          ))}
        </div>
      ))}
      <button className="main" disabled={!ready} onClick={() => onDone({ name: name.trim(), ...answers })}>Let's go</button>
    </>
  );
}

function Today({ user, done, target, comeback, onStart }) {
  const [resting, setResting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function invite() {
    try {
      if (navigator.share) await navigator.share({ text: "Join my Relay squad.", url: inviteLink });
      else { await navigator.clipboard.writeText(inviteLink); setCopied(true); }
    } catch { /* share cancelled */ }
  }
  return (
    <>
      <p className="muted">Hi {user.name} · {user.goal}</p>
      <h1>{comeback ? "Good to see you again" : "One small step today"}</h1>
      <div className="card">
        <div className="big">{target}</div>
        <p className="muted">{comeback ? "reps. A lighter comeback leg." : "reps is enough"}</p>
      </div>
      <div className="card row">
        <span>Friends</span>
        <button className="pill on tight" onClick={invite}>{copied ? "Link copied" : "Invite"}</button>
      </div>
      {done && <p>You've already moved the baton today.</p>}
      {resting && <p>That's okay. Your progress stays, and your squad can carry this leg.</p>}
      <button className="main" onClick={onStart}>Start</button>
      <button className="second" onClick={() => setResting(true)}>Not today</button>
    </>
  );
}

function Workout({ target, gear, onFinish, onBack }) {
  const [reps, setReps] = useState(0);
  const [camera, setCamera] = useState(false);
  const [music, setMusic] = useState(true);
  const [move, setMove] = useState("Squats");
  const [beatNo, setBeatNo] = useState(0);
  const [started, setStarted] = useState(false);

  // The exercise starts when the camera video begins playing
  useEffect(() => {
    const ready = (e) => { if (e.target.tagName === "VIDEO") setStarted(true); };
    document.addEventListener("playing", ready, true);
    return () => document.removeEventListener("playing", ready, true);
  }, []);

  // Spoken instructions for the chosen move
  useEffect(() => {
    if (started) say(`Let's start ${move}. ${MOVES[move].join(" ")} Stop if anything hurts.`);
  }, [started, move]);

  useEffect(() => () => { window.speechSynthesis?.cancel(); duck(false); }, []);
  useEffect(() => onBeat(setBeatNo), []);
  const cue = beatNo % 4 < 2 ? "Down" : "Up"; // 2 beats down, 2 beats up
  // The song grows: more sounds at halfway and at your goal
  const level = reps >= target ? 4 : reps >= target / 2 ? 3 : 2;

  useEffect(() => {
    if (music && started) startBeat(level);
    return stopBeat;
  }, [level, music, started]);

  useEffect(() => {
    if (music && reps) repNote(reps);
    if (music && reps === target) celebrate();
  }, [reps]);

  function addRep() {
    setStarted(true);
    setReps((r) => {
      const n = r + 1;
      const cheers = ["Nice one", "You've got this", "Looking good", "Keep going"];
      say(
        n === target ? "You did it! Your squad will love this."
        : n === Math.ceil(target / 2) ? "Halfway there, great job"
        : n % 3 === 0 ? `${n}. ${cheers[(n / 3 - 1) % cheers.length]}`
        : String(n)
      );
      return n;
    });
  }

  return (
    <>
      <h1>{move}</h1>
      {reps === 0 && (
        <div>
          {Object.keys(MOVES).map((m) => (
            <button key={m} className={move === m ? "pill on" : "pill"} onClick={() => { setMove(m); setCamera(false); }}>{m}</button>
          ))}
        </div>
      )}
      {reps === 0 && (
        <ol className="card steps">
          {MOVES[move].map((step) => <li key={step}>{step}</li>)}
          {move === "Squats" && gear === "A chair" && <li>Put a sturdy chair behind you and lightly touch the seat.</li>}
        </ol>
      )}
      <p className="muted">Go at your own pace. Stop if anything hurts.</p>
      {camera && <CameraCounter onRep={addRep} />}
      {music && move !== "Knee raises" && <p key={beatNo} className="cue">{cue}</p>}
      <button className="counter" onClick={addRep}>
        <span className="big">{reps}</span>
        <span className="muted">of {target} · {camera ? "AI is counting" : "tap after each rep"}</span>
      </button>
      {move === "Squats" && (
        <button className="second" onClick={() => { if (!started) unlock(); setCamera(!camera); }}>
          {camera ? "Turn camera off" : started ? "Count with AI camera" : "Start with AI camera"}
        </button>
      )}
      {camera && <p className="muted">Video stays on your phone.</p>}
      {!started && <button className="second" onClick={() => setStarted(true)}>Start without camera</button>}
      <button className="second" onClick={() => setMusic(!music)}>
        {music ? "Music off" : "Music on"}
      </button>
      <button className="main" disabled={reps === 0} onClick={() => onFinish(reps)}>Pass the baton</button>
      <button className="second" onClick={onBack}>Back</button>
    </>
  );
}

function Meals() {
  const [meals, setMeals] = useState(() => load("relay-meals", []));
  const [text, setText] = useState("");
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

  function speak() {
    const r = new Speech();
    r.onresult = (e) => setText(e.results[0][0].transcript);
    r.start();
  }
  function add() {
    const next = [{ id: Date.now(), text: text.trim(), date: today() }, ...meals].slice(0, 20);
    store("relay-meals", next);
    setMeals(next);
    setText("");
  }

  return (
    <div className="card">
      <p>Meal note</p>
      <input placeholder="What did you eat?" value={text} onChange={(e) => setText(e.target.value)} />
      {Speech && <button className="pill" onClick={speak}>Speak</button>}
      <button className="pill on" disabled={!text.trim()} onClick={add}>Save</button>
      {meals.filter((m) => m.date === today()).map((m) => <p key={m.id} className="muted">{m.text}</p>)}
    </div>
  );
}

function Progress({ log, onEdit }) {
  const days = log.days ?? (log.last ? [log.last] : []);
  const count = days.length;
  return (
    <>
      <h1>Your progress</h1>
      <div className="card">
        <div className="big">{log.all ?? log.total}</div>
        <p className="muted">reps so far. Every one counts.</p>
      </div>
      <div className="card">
        <p>Last 7 days</p>
        <div className="dots">
          {[6, 5, 4, 3, 2, 1, 0].map((n) => <i key={n} className={days.includes(dayAgo(n)) ? "on" : ""} />)}
        </div>
      </div>
      <div className="card">
        <p>Next goal</p>
        <p className="muted">
          {count < 2 ? "Come back for your second day." : count < 7 ? `${7 - count} more active days to reach 7. They don't need to be in a row.` : "You've reached 7 active days!"}
        </p>
      </div>
      <Meals />
      <button className="second" onClick={onEdit}>Change my answers</button>
    </>
  );
}

function Squad({ user, reps, added }) {
  const [rows, setRows] = useState([]);
  const [offline, setOffline] = useState(false);
  const [cheered, setCheered] = useState({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let timer, stopped = false;
    async function refresh() {
      try {
        const data = await getSquad();
        if (!stopped) { setRows(data); setOffline(false); }
      } catch { if (!stopped) setOffline(true); }
      if (!stopped) timer = setTimeout(refresh, 5000);
    }
    saveMe(user.name, reps).catch(() => setOffline(true)).finally(refresh);
    return () => { stopped = true; clearTimeout(timer); };
  }, [user.name, reps]);

  const friends = rows.filter((m) => m.id !== myId);
  const mine = rows.find((m) => m.id === myId);
  const members = [
    { id: myId, name: `${user.name} (you)`, reps },
    ...(friends.length ? friends : DEMO),
  ];
  const total = members.reduce((sum, m) => sum + m.reps, 0);
  const percent = Math.min(100, (total / WEEK_GOAL) * 100);
  const next = STOPS.find((s) => s.at > total);
  const latest = STOPS.filter((s) => s.at > 0 && total >= s.at).pop();

  async function invite() {
    const text = "Join my Relay squad. Every rep moves us forward.";
    try {
      if (navigator.share) await navigator.share({ text, url: inviteLink });
      else { await navigator.clipboard.writeText(inviteLink); setCopied(true); }
    } catch { /* share cancelled */ }
  }

  async function shareWin() {
    const text = `I added ${added} reps to my squad on Relay.`;
    try {
      if (navigator.share) await navigator.share({ text, url: inviteLink });
      else await navigator.clipboard.writeText(`${text} ${inviteLink}`);
    } catch { /* share cancelled */ }
  }

  function sendCheer(m) {
    setCheered({ ...cheered, [m.id]: true });
    if (m.week) cheer(m);
  }

  return (
    <>
      <h1>{added ? `+${added} reps. Baton moved!` : "Your squad's route"}</h1>
      {offline && <p className="muted">Can't reach your squad right now. Your reps are safe.</p>}
      <div className={added ? "card glow" : "card"}>
        <div className="big">{total}</div>
        <p className="muted">{next ? `${next.at - total} reps to ${next.name}` : "You reached the Summit!"}</p>
        <div className="track">
          <div className="legs">
            {members.map((m, i) => (
              <span key={m.id} style={{ width: `${(m.reps / Math.max(total, WEEK_GOAL)) * 100}%`, background: LEG_COLORS[i % 4] }} />
            ))}
          </div>
          <div className="baton" style={{ left: `${percent}%` }} />
        </div>
        <div className="row stops">
          {STOPS.map((s) => <small key={s.name} className={total >= s.at ? "reached" : "muted"}>{s.name}</small>)}
        </div>
      </div>
      {added > 0 && <button className="second" onClick={shareWin}>Share my win</button>}
      <div className="card">
        <p>Squad stamps</p>
        <div className="stamps">
          {STOPS.slice(1).map((s) => (
            <div key={s.name} className={total >= s.at ? "stamp got" : "stamp"}>
              <span>{total >= s.at ? STAMPS[s.name][0] : "🔒"}</span>
              <small>{s.name}</small>
            </div>
          ))}
        </div>
        <p className="muted">{latest ? STAMPS[latest.name][1] : "Reach the Park to unlock your first stamp."}</p>
      </div>
      {mine?.cheers > 0 && <p>👏 Your squad sent you {mine.cheers} cheers this week.</p>}
      <p className="muted">Every rep counts for the team, so cover for whoever's busy.</p>
      {members.map((m, i) => (
        <div className="card row" key={m.id}>
          <span><i className="leg-dot" style={{ background: LEG_COLORS[i % 4] }} />{m.name} · <strong>{m.reps}</strong></span>
          {m.id !== myId && (
            <button className="pill on tight" disabled={cheered[m.id]} onClick={() => sendCheer(m)}>
              {cheered[m.id] ? "Cheered ✓" : "Cheer"}
            </button>
          )}
        </div>
      ))}
      {!friends.length && <p className="muted">Demo friends leave when a real friend joins.</p>}
      <div className="card row">
        <span>Friends</span>
        <button className="pill on tight" onClick={invite}>{copied ? "Link copied" : "Invite"}</button>
      </div>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(() => load("relay-user", null));
  const [log, setLog] = useState(() => load("relay-log", { total: 0, last: null }));
  const [screen, setScreen] = useState("today");
  const [added, setAdded] = useState(0);

  if (!user) {
    return <main className="phone"><Onboarding onDone={(d) => { store("relay-user", d); setUser(d); }} /></main>;
  }

  const reps = log.week === thisWeek() ? log.total : 0;
  const daysAway = log.last ? (new Date(today()) - new Date(log.last)) / 86400000 : 0;
  const comeback = daysAway > 1;
  const full = Math.round(BASE[user.level] * TIME[user.time] * (GOAL_FACTOR[user.goal] ?? 1));
  const planned = Math.max(3, full + (user.extra ?? 0));
  const target = comeback ? Math.ceil(planned / 2) : planned;

  function feel(change) {
    const next = { ...user, extra: (user.extra ?? 0) + change };
    store("relay-user", next);
    setUser(next);
    setAdded(0);
  }

  function go(name) { setAdded(0); setScreen(name); }
  function finish(count) {
    const days = log.days ?? (log.last ? [log.last] : []);
    const nextLog = {
      total: reps + count, last: today(), week: thisWeek(),
      all: (log.all ?? log.total) + count,
      days: days.includes(today()) ? days : [...days, today()],
    };
    store("relay-log", nextLog);
    setLog(nextLog);
    setAdded(count);
    setScreen("squad");
  }

  return (
    <main className="phone">
      {screen === "today" && <Today user={user} done={log.last === today()} target={target} comeback={comeback} onStart={() => go("workout")} />}
      {screen === "workout" && <Workout target={target} gear={user.gear} onFinish={finish} onBack={() => go("today")} />}
      {screen === "squad" && added > 0 && (
        <div className="card">
          <p>How did it feel? Your next goal adjusts.</p>
          {[["Easy", 2], ["Good", 0], ["Hard", -2]].map(([label, change]) => (
            <button key={label} className="pill" onClick={() => feel(change)}>{label}</button>
          ))}
        </div>
      )}
      {screen === "squad" && <Squad user={user} reps={reps} added={added} />}
      {screen === "progress" && <Progress log={log} onEdit={() => { setUser(null); go("today"); }} />}
      {screen !== "workout" && (
        <nav className="bar">
          {["today", "progress", "squad"].map((s) => (
            <button key={s} className={screen === s ? "active" : ""} onClick={() => go(s)}>
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </nav>
      )}
    </main>
  );
}