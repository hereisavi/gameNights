import { WORDS_EN } from "../data/words-en";
import { STORY_PACK_V1, wordsForChapter } from "../data/story-pack-v1";
import type {
  Card,
  CardType,
  GameState,
  Seat,
  SessionMode,
  Team,
  VariationId,
} from "./types";
import { isCoopVariation, isDualKeyVariation } from "./types";

/** Mulberry32 — deterministic PRNG from a numeric seed. */
export function mulberry32(seed: number) {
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

export function shuffle<T>(arr: T[], rand: () => number): T[] {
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

const COOP_AGENTS = 15;
const COOP_BYSTANDERS = 9;
const COOP_TIMERS = 9;

function classicTypes(startingTeam: Team, rand: () => number): CardType[] {
  const otherTeam: Team = startingTeam === "red" ? "blue" : "red";
  return shuffle(
    [
      ...Array(9).fill(startingTeam),
      ...Array(8).fill(otherTeam),
      ...Array(7).fill("bystander"),
      "assassin" as CardType,
    ],
    rand
  );
}

/** Shared 15-agent layout (Sounding). */
function sharedCoopTypes(rand: () => number): CardType[] {
  return shuffle(
    [
      ...Array(COOP_AGENTS).fill("agent"),
      ...Array(COOP_BYSTANDERS).fill("bystander"),
      "assassin" as CardType,
    ],
    rand
  );
}

/**
 * Official Duet dual keys:
 * - 3 double agents, 6 A-only, 6 B-only → 15 unique / 9 per side
 * - Assassins: 1 shared black, 1 that is partner's agent, 1 that is bystander for partner
 */
export function generateDuetSides(rand: () => number): {
  sideA: CardType[];
  sideB: CardType[];
} {
  const idxs = shuffle(
    Array.from({ length: 25 }, (_, i) => i),
    rand
  );
  const doubleAgents = idxs.slice(0, 3);
  const aOnly = idxs.slice(3, 9);
  const bOnly = idxs.slice(9, 15);
  const other = idxs.slice(15); // 10

  const aAgents = new Set([...doubleAgents, ...aOnly]);
  const bAgents = new Set([...doubleAgents, ...bOnly]);

  const sharedAssassin = other[0]!;
  const aAssassinOnBAgent = bOnly[0]!;
  const aAssassinBystanderForB = other[1]!;
  const bAssassinOnAAgent = aOnly[0]!;
  const bAssassinBystanderForA = other[2]!;

  const aAssassins = new Set([
    sharedAssassin,
    aAssassinOnBAgent,
    aAssassinBystanderForB,
  ]);
  const bAssassins = new Set([
    sharedAssassin,
    bAssassinOnAAgent,
    bAssassinBystanderForA,
  ]);

  const sideA: CardType[] = Array(25);
  const sideB: CardType[] = Array(25);
  for (let i = 0; i < 25; i++) {
    sideA[i] = aAgents.has(i)
      ? "agent"
      : aAssassins.has(i)
        ? "assassin"
        : "bystander";
    sideB[i] = bAgents.has(i)
      ? "agent"
      : bAssassins.has(i)
        ? "assassin"
        : "bystander";
  }
  return { sideA, sideB };
}

function publicTypeFromSides(a: CardType, b: CardType): CardType {
  if (a === "agent" || b === "agent") return "agent";
  if (a === "assassin" && b === "assassin") return "assassin";
  return "bystander";
}

export function keyTypeForSeat(card: Card, seat: Seat): CardType {
  if (seat === "a") return card.sideA ?? card.type;
  return card.sideB ?? card.type;
}

/** Deterministic survey for Sounding — same on every device. */
export function prepareSoundingSurvey(state: GameState): GameState {
  if (state.variation !== "sounding") return state;

  const seed = hashCode(
    `${state.code}:${state.round}:${state.turnIndex}:${state.clueSeat}:survey:${state.triangulationReady ? 4 : 3}`
  );
  const rand = mulberry32(seed);
  const size = state.triangulationReady ? 4 : 3;

  const unrevealedAgents = state.cards.filter(
    (c) => c.type === "agent" && !c.revealed
  );
  const unrevealedBystanders = state.cards.filter(
    (c) => c.type === "bystander" && !c.revealed
  );

  const picked = shuffle(unrevealedAgents, rand).slice(0, size);
  let surveyIds = picked.map((c) => c.id);
  let falseBearingId: number | null = null;
  let falseBearingPending = state.falseBearingPending;

  if (
    falseBearingPending &&
    surveyIds.length > 0 &&
    unrevealedBystanders.length > 0
  ) {
    const decoy = shuffle(unrevealedBystanders, rand)[0]!;
    const replaceAt = Math.floor(rand() * surveyIds.length);
    surveyIds = [...surveyIds];
    surveyIds[replaceAt] = decoy.id;
    falseBearingId = decoy.id;
    falseBearingPending = false;
  }

  return {
    ...state,
    surveyIds,
    surveySize: size,
    falseBearingId,
    falseBearingPending,
    triangulationReady: false,
  };
}

export function generateBoard(
  code: string,
  mode: SessionMode = "local",
  round = 1,
  variation: VariationId = "classic",
  options?: {
    memoryFade?: boolean;
    storyChapter?: number;
  }
): GameState {
  const room = normalizeRoomCode(code);
  const safeRound = Math.max(1, Math.floor(round) || 1);
  const coop = isCoopVariation(variation);
  const dual = isDualKeyVariation(variation);
  const storyChapter =
    variation === "story"
      ? Math.min(
          Math.max(1, options?.storyChapter ?? 1),
          STORY_PACK_V1.chapters.length
        )
      : 0;

  const seed = hashCode(
    `${room}:${safeRound}:${variation}:${storyChapter || 0}`
  );
  const rand = mulberry32(seed);

  const pool =
    variation === "story"
      ? wordsForChapter(storyChapter, WORDS_EN)
      : WORDS_EN;
  const words = shuffle(pool, rand).slice(0, 25);
  const startingTeam: Team = rand() < 0.5 ? "red" : "blue";
  const startingSeat: Seat = rand() < 0.5 ? "a" : "b";

  let cards: Card[];

  if (dual) {
    const { sideA, sideB } = generateDuetSides(rand);
    cards = words.map((word, id) => ({
      id,
      word,
      type: publicTypeFromSides(sideA[id]!, sideB[id]!),
      sideA: sideA[id],
      sideB: sideB[id],
      revealed: false,
    }));
  } else if (variation === "sounding") {
    const types = sharedCoopTypes(rand);
    cards = words.map((word, id) => ({
      id,
      word,
      type: types[id]!,
      revealed: false,
    }));
  } else {
    const types = classicTypes(startingTeam, rand);
    cards = words.map((word, id) => ({
      id,
      word,
      type: types[id]!,
      revealed: false,
    }));
  }

  let state: GameState = {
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
    timerTokens: coop ? COOP_TIMERS : 0,
    maxTimerTokens: coop ? COOP_TIMERS : 0,
    turnIndex: 0,
    memoryFade: options?.memoryFade ?? coop,
    fadeAfterTurns: 2,
    fadedIds: [],
    storyChapter,
    storyPackId: variation === "story" ? STORY_PACK_V1.id : null,
    clueSeat: startingSeat,
    surveyIds: [],
    surveySize: 3,
    falseBearingId: null,
    falseBearingPending: variation === "sounding",
    triangulationReady: false,
  };

  if (variation === "sounding") {
    state = prepareSoundingSurvey(state);
  }

  return state;
}
