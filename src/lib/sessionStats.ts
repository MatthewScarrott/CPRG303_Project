// Pure helpers that turn sessions into what the screens show.
// No database code here: everything works on the arrays from useBoardBase().
import type { GameSession, PlayerScore } from "@/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Reads "2026-11-21" as that local day, and a full timestamp in local time, so neither shifts a day.
export const parseDay = (value: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value); // a plain day only; timestamps use local time below
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(value);
};

// Date → "2026-11-21" for playedOn
export const toDayString = (d: Date): string => {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

// "Nov 21"
export const shortDate = (value: string) => {
  const d = parseDay(value);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

// "Nov 21, 2026"
export const longDate = (value: string) => {
  const d = parseDay(value);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

// "Saturday, Nov 21, 2026"
export const fullDate = (value: string) => `${DAYS[parseDay(value).getDay()]}, ${longDate(value)}`;

// "NOV"
export const monthAbbr = (value: string) => MONTHS[parseDay(value).getMonth()].toUpperCase();

// "21"
export const dayOfMonth = (value: string) => String(parseDay(value).getDate());

// Newest first, by the day played, then by when it was saved
export const sortNewestFirst = (list: GameSession[]): GameSession[] => {
  return [...list].sort((a, b) =>
    parseDay(b.playedOn).getTime() - parseDay(a.playedOn).getTime() || b.createdAt.localeCompare(a.createdAt));
};

export const winners = (s: GameSession): PlayerScore[] => s.playerScores.filter((p) => p.isWinner);

// "Maya · 10 pts" or "Maya & Kevin · 10 pts"
export const winnerText = (s: GameSession): string => {
  const w = winners(s);
  if (w.length === 0) {
    return "No winner marked";
  }
  return `${w.map((p) => p.playerName).join(" & ")} · ${w[0].score} pts`;
};

export type RankedScore = {
  playerName: string;
  score: number;
  isWinner: boolean;
  rank: number;
};

// Players ranked by score, highest first. Tied players share a rank: 1, 1, 3.
export const ranked = (s: GameSession): RankedScore[] => {
  const sorted = [...s.playerScores].sort((a, b) => b.score - a.score);
  return sorted.map((p) => ({ ...p, rank: sorted.findIndex((q) => q.score === p.score) + 1 }));
};

export type WinCount = { name: string; wins: number };

// Every player who appears in these sessions with their win count, most wins first
export const winsByPlayer = (list: GameSession[]): WinCount[] => {
  const map = new Map<string, WinCount>();
  for (const s of list) {
    for (const p of s.playerScores) {
      const key = p.playerName.trim().toLowerCase();
      if (!key) {
        continue;
      }
      const entry = map.get(key) ?? { name: p.playerName.trim(), wins: 0 };
      if (p.isWinner) {
        entry.wins += 1;
      }
      map.set(key, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
};

export type HighScore = { score: number; name: string; playedOn: string };

export type GameSummary = {
  count: number;
  firstPlayed: string | null;
  lastSession: GameSession | null;
  highest: HighScore | null;
  topWinner: WinCount | null;
  avgWinningScore: number | null;
  avgPlayers: number | null;
};

// Numbers for the stat tiles on Game Detail and Statistics
export const summarise = (list: GameSession[]): GameSummary => {
  const newest = sortNewestFirst(list);

  let highest: HighScore | null = null;
  for (const s of list) {
    for (const p of s.playerScores) {
      if (!highest || p.score > highest.score) {
        highest = { score: p.score, name: p.playerName, playedOn: s.playedOn };
      }
    }
  }

  // The winning score of each session that has a winner
  const winningScores = list.filter((s) => winners(s).length > 0).map((s) => winners(s)[0].score);

  // Players tied on the most wins share the title: "Hardy & Maya"
  const all = winsByPlayer(list);
  const best = all.length > 0 ? all[0].wins : 0;
  const tied = all.filter((w) => w.wins === best);
  const top = best > 0 ? { name: tied.map((w) => w.name).join(" & "), wins: best } : null;

  return {
    count: list.length,
    firstPlayed: newest.length > 0 ? newest[newest.length - 1].playedOn : null,
    lastSession: newest.length > 0 ? newest[0] : null,
    highest,
    topWinner: top,
    avgWinningScore: winningScores.length > 0 ? winningScores.reduce((a, b) => a + b, 0) / winningScores.length : null,
    avgPlayers: list.length > 0 ? list.reduce((a, s) => a + s.playerCount, 0) / list.length : null,
  };
};

// 10.333 → "10.3", 10 → "10"
export const oneDecimal = (n: number) => (Math.round(n * 10) / 10).toString();
