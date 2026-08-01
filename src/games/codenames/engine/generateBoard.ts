import { WORDS_EN } from "../data/words-en";
import type { Card, CardType, GameState, SessionMode, Team, VariationId } from "./types";

/** Mulberry32 — deterministic PRNG from a numeric seed. */
function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash a room code string into a 32-bit seed. */
export function hashCode(code: string): number {
  const normalized = code.trim().toUpperCase();
  let h = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    h ^= normalized.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 5): string {
  let out = "";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

export function generateBoard(
  code: string,
  mode: SessionMode = "local",
  round = 1,
  variation: VariationId = "classic"
): GameState {
  const room = normalizeRoomCode(code);
  const safeRound = Math.max(1, Math.floor(round) || 1);
  // Room code stays stable for the group; round changes the word layout.
  const seed = hashCode(`${room}:${safeRound}:${variation}`);
  const rand = mulberry32(seed);

  const words = shuffle(WORDS_EN, rand).slice(0, 25);
  const startingTeam: Team = rand() < 0.5 ? "red" : "blue";
  const otherTeam: Team = startingTeam === "red" ? "blue" : "red";

  const types: CardType[] = [
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(otherTeam),
    ...Array(7).fill("bystander"),
    "assassin",
  ];
  const shuffledTypes = shuffle(types, rand);

  const cards: Card[] = words.map((word, id) => ({
    id,
    word,
    type: shuffledTypes[id]!,
    revealed: false,
  }));

  return {
    code: room,
    mode,
    variation,
    round: safeRound,
    cards,
    startingTeam,
    turn: startingTeam,
    phase: mode === "local" ? "play" : "clue",
    clue: null,
    guessesRemaining: 0,
    winner: null,
    losingTeam: null,
    clueLog: [],
  };
}
