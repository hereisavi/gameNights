import { getCategory, type CategoryId } from "../data/categories";
import type { AnswerOption, FoilState, Player, RoundRecord } from "./types";
import { DEFAULT_ROUNDS, MAX_PLAYERS, MIN_PLAYERS } from "./types";
import type { TableMode } from "@/games/session";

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

function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashCode(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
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

function newPlayerId(): string {
  return `p_${Math.random().toString(36).slice(2, 9)}`;
}

export function createLobby(
  code: string,
  categoryId: CategoryId,
  targetRounds = DEFAULT_ROUNDS,
  mode: TableMode = "hosted"
): FoilState {
  const room = normalizeRoomCode(code);
  const cat = getCategory(categoryId);
  const rand = mulberry32(hashCode(`${room}:${categoryId}`));
  const deck = shuffle(
    cat.prompts.map((p) => p.id),
    rand
  );

  return {
    code: room,
    mode,
    categoryId,
    players: [],
    phase: "lobby",
    deck,
    deckIndex: 0,
    promptId: null,
    prompt: null,
    realAnswer: null,
    foils: {},
    options: [],
    votes: {},
    roundsPlayed: 0,
    targetRounds: Math.max(1, Math.min(10, targetRounds)),
    history: [],
  };
}

export function addPlayer(
  state: FoilState,
  name: string
): { state: FoilState; player: Player | null } {
  if (state.phase !== "lobby") return { state, player: null };
  const trimmed = name.trim().slice(0, 18);
  if (!trimmed) return { state, player: null };
  if (state.players.length >= MAX_PLAYERS) return { state, player: null };
  if (
    state.players.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())
  ) {
    return { state, player: null };
  }
  const player: Player = { id: newPlayerId(), name: trimmed, score: 0 };
  return {
    state: { ...state, players: [...state.players, player] },
    player,
  };
}

export function removePlayer(state: FoilState, id: string): FoilState {
  if (state.phase !== "lobby") return state;
  return { ...state, players: state.players.filter((p) => p.id !== id) };
}

/** Votes per option id (for anonymous tallies on the board). */
export function voteTally(state: FoilState): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const optionId of Object.values(state.votes)) {
    tally[optionId] = (tally[optionId] ?? 0) + 1;
  }
  return tally;
}

/** Player ids with the highest score this round (ties allowed). */
export function roundWinners(state: FoilState): Player[] {
  const last = state.history[state.history.length - 1];
  if (!last) return [];
  let best = -1;
  for (const p of state.players) {
    const s = last.roundScores[p.id] ?? 0;
    if (s > best) best = s;
  }
  if (best <= 0) return [];
  return state.players.filter((p) => (last.roundScores[p.id] ?? 0) === best);
}

function loadPrompt(state: FoilState): FoilState {
  const cat = getCategory(state.categoryId);
  const id = state.deck[state.deckIndex % state.deck.length];
  const card = cat.prompts.find((p) => p.id === id);
  if (!card) return state;
  return {
    ...state,
    promptId: card.id,
    prompt: card.prompt,
    realAnswer: card.answer,
    foils: {},
    options: [],
    votes: {},
    phase: "write",
  };
}

export function startGame(state: FoilState): FoilState {
  if (state.phase !== "lobby") return state;
  if (state.players.length < MIN_PLAYERS) return state;
  return loadPrompt(state);
}

/** Parallel write — each phone submits for its playerId. */
export function submitFoil(
  state: FoilState,
  playerId: string,
  text: string
): FoilState {
  if (state.phase !== "write") return state;
  if (!state.players.some((p) => p.id === playerId)) return state;
  if (state.foils[playerId]) return state; // already locked

  const cleaned = text.trim().slice(0, 120);
  if (!cleaned) return state;
  if (
    state.realAnswer &&
    cleaned.toLowerCase() === state.realAnswer.toLowerCase()
  ) {
    return state;
  }

  const foils = { ...state.foils, [playerId]: cleaned };
  if (Object.keys(foils).length >= state.players.length) {
    return enterVote({ ...state, foils });
  }
  return { ...state, foils };
}

function enterVote(state: FoilState): FoilState {
  const options: AnswerOption[] = [
    {
      id: "real",
      text: state.realAnswer ?? "",
      authorId: null,
    },
    ...Object.entries(state.foils).map(([authorId, text]) => ({
      id: `foil-${authorId}`,
      text,
      authorId,
    })),
  ];
  const rand = mulberry32(
    hashCode(`${state.code}:${state.promptId}:${state.roundsPlayed}`)
  );
  return {
    ...state,
    phase: "vote",
    options: shuffle(options, rand),
    votes: {},
  };
}

/** Parallel vote — each phone picks an option. */
export function submitVote(
  state: FoilState,
  playerId: string,
  optionId: string
): FoilState {
  if (state.phase !== "vote") return state;
  if (!state.players.some((p) => p.id === playerId)) return state;
  if (state.votes[playerId]) return state;
  if (!state.options.some((o) => o.id === optionId)) return state;

  const votes = { ...state.votes, [playerId]: optionId };
  if (Object.keys(votes).length >= state.players.length) {
    return scoreRound({ ...state, votes });
  }
  return { ...state, votes };
}

function scoreRound(state: FoilState): FoilState {
  const roundScores: Record<string, number> = {};
  for (const p of state.players) roundScores[p.id] = 0;

  for (const [voterId, optionId] of Object.entries(state.votes)) {
    if (optionId === "real") {
      roundScores[voterId] = (roundScores[voterId] ?? 0) + 2;
    } else {
      const opt = state.options.find((o) => o.id === optionId);
      if (opt?.authorId && opt.authorId !== voterId) {
        roundScores[opt.authorId] = (roundScores[opt.authorId] ?? 0) + 1;
      }
    }
  }

  const players = state.players.map((p) => ({
    ...p,
    score: p.score + (roundScores[p.id] ?? 0),
  }));

  const record: RoundRecord = {
    promptId: state.promptId ?? "",
    prompt: state.prompt ?? "",
    realAnswer: state.realAnswer ?? "",
    foils: Object.entries(state.foils).map(([pid, text]) => ({
      playerId: pid,
      text,
    })),
    votes: { ...state.votes },
    roundScores,
  };

  return {
    ...state,
    players,
    phase: "reveal",
    history: [...state.history, record],
    roundsPlayed: state.roundsPlayed + 1,
  };
}

export function advanceAfterReveal(state: FoilState): FoilState {
  if (state.phase !== "reveal") return state;
  if (state.roundsPlayed >= state.targetRounds) {
    return { ...state, phase: "ended" };
  }
  return loadPrompt({
    ...state,
    deckIndex: state.deckIndex + 1,
  });
}

export function categoryTitle(id: CategoryId): string {
  return getCategory(id).title;
}

export function foilsReadyCount(state: FoilState): number {
  return Object.keys(state.foils).length;
}

export function votesReadyCount(state: FoilState): number {
  return Object.keys(state.votes).length;
}
