import type { CategoryId } from "../data/categories";
import type { TableMode } from "@/games/session";

export type FoilPhase =
  | "lobby"
  | "write"
  | "vote"
  | "reveal"
  | "ended";

export type FoilRole = "display" | "player";

export interface Player {
  id: string;
  name: string;
  score: number;
}

/** One answer option in the vote list — real or a player's foil. */
export interface AnswerOption {
  id: string;
  text: string;
  /** null = authentic answer from the deck */
  authorId: string | null;
}

export interface RoundRecord {
  promptId: string;
  prompt: string;
  realAnswer: string;
  foils: { playerId: string; text: string }[];
  /** playerId → optionId they voted for */
  votes: Record<string, string>;
  /** Points earned this round by playerId */
  roundScores: Record<string, number>;
}

export interface FoilState {
  code: string;
  mode: TableMode;
  categoryId: CategoryId;
  players: Player[];
  phase: FoilPhase;
  /** Shuffled prompt ids for this room */
  deck: string[];
  deckIndex: number;
  /** Current prompt */
  promptId: string | null;
  prompt: string | null;
  realAnswer: string | null;
  /** playerId → foil text (submitted) */
  foils: Record<string, string>;
  /** Shuffled options for voting (set when entering vote) */
  options: AnswerOption[];
  /** playerId → optionId */
  votes: Record<string, string>;
  roundsPlayed: number;
  targetRounds: number;
  history: RoundRecord[];
}

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const DEFAULT_ROUNDS = 5;
