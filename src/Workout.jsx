import { useEffect, useState } from "react";
import { startBeat, stopBeat, repNote } from "./beat";

const card = { background: "#0E1410", border: "1px solid rgba(255,255,255,.09)", borderRadius: 18, padding: 20, margin: "12px 0", textAlign: "center" };
const main = { width: "100%", padding: 16, borderRadius: 14, border: 0, background: "#B7FF00", color: "#101800", fontWeight: 800 };
const second = { ...main, marginTop: 10, background: "transparent", color: "#F4F7F2", border: "1px solid rgba(255,255,255,.2)" };

const readLast = () => { try { return Number(localStorage.getItem("relay-last")); } catch { return 0; } };

export default function Workout() {
  const [active, setActive] = useState(false);
  const [reps, setReps] = useState(0);
  const [last] = useState(readLast);
  const missed = last && Date.now() - last > 2 * 86400000;

  useEffect(() => stopBeat, []);

  const start = () => { setReps(0); setActive(true); startBeat(2); };
  const addRep = () => { repNote(reps); setReps(reps + 1); };
  const finish = () => {
    stopBeat();
    setActive(false);
    if (reps) { try { localStorage.setItem("relay-last", Date.now()); } catch {} }
  };

  return (
    <div style={{ maxWidth: 390, margin: "0 auto", padding: 20 }}>
      <h1>{missed ? "Welcome back. Start small." : "One small step today"}</h1>
      <div style={card}>
        <div style={{ fontSize: 80, fontWeight: 800 }}>{reps}</div>
        <p style={{ color: "#A4AEA5" }}>Every rep moves you forward</p>
      </div>
      {active ? (
        <>
          <button style={main} onClick={addRep}>+1 squat</button>
          <button style={second} onClick={finish}>Finish</button>
        </>
      ) : (
        <button style={main} onClick={start}>Start</button>
      )}
    </div>
  );
}