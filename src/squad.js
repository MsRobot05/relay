import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;
const db = url && key ? createClient(url, key) : null;

function remember(name, make) {
  let value = localStorage.getItem(name);
  if (!value) {
    value = make();
    localStorage.setItem(name, value);
  }
  return value;
}

const invited = new URLSearchParams(location.search).get("room");
if (invited) localStorage.setItem("relay-room", invited);

export const room = remember("relay-room", () => crypto.randomUUID().slice(0, 8));
export const myId = remember("relay-id", () => crypto.randomUUID());
export const inviteLink = `${location.origin}${location.pathname}?room=${room}`;

// weeks start on Monday
export function thisWeek() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toLocaleDateString("en-CA");
}

export async function saveMe(name, reps) {
  if (!db) throw new Error("Supabase keys missing");
  const { error } = await db.from("members")
    .upsert({ room, id: myId, name: name.slice(0, 20), reps, week: thisWeek() });
  if (error) throw error;
}

export async function getSquad() {
  const { data, error } = await db.from("members")
    .select("*").eq("room", room).eq("week", thisWeek()).order("name");
  if (error) throw error;
  return data;
}

export async function cheer(member) {
  await db.from("members").update({ cheers: member.cheers + 1 })
    .match({ room, id: member.id, week: member.week });
}