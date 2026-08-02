export type Team = "red" | "blue";
/** agent = cooperative green; red/blue = classic teams */
export type CardType = Team | "bystander" | "assassin" | "agent";

/** Which private seat owns the active clue / key. */
export type Seat = "a" | "b";

/**
 * display — shared board
 * spymaster — classic full key
 * player-a / player-b — private Duet / Sounding seats
 */
export type Role = "display" | "spymaster" | "player-a" | "player-b";

export type SessionMode = "local" | "remote";
export type VariationId =
  | "classic"
  | "duet"
  | "sounding"
  | "pictures"
  | "story";

export interface Card {
  id: number;
  word: string;
  /**
   * Classic: the card's type.
   * Coop: public/revealed type (set on reveal from the clue-giver's key,
   * or the shared type for Sounding).
   */
  type: CardType;
  /** Official Duet / Story — player A's private key. */
  sideA?: CardType;
  /** Official Duet / Story — player B's private key. */
  sideB?: CardType;
  revealed: boolean;
  /** Turn index when revealed (for memory fade). */
  revealedOnTurn?: number;
}

export interface Clue {
  word: string;
  number: number;
}

export interface ClueLogEntry {
  word: string;
  number: number;
  team?: Team;
  seat?: Seat;
  /** Cards contacted under this clue — for constellation. */
  contactedIds: number[];
}

export type GamePhase = "clue" | "guess" | "play" | "ended";

export type Winner =
  | Team
  | "assassin-loss"
  | "coop-win"
  | "coop-loss"
  | null;

export interface GameState {
  code: string;
  mode: SessionMode;
  variation: VariationId;
  /** Increments each new game in the same room — part of the board seed. */
  round: number;
  cards: Card[];
  startingTeam: Team;
  turn: Team;
  phase: GamePhase;
  clue: Clue | null;
  guessesRemaining: number;
  winner: Winner;
  losingTeam: Team | null;
  clueLog: ClueLogEntry[];
  /** Coop: remaining mission timer tokens (0 = lose). */
  timerTokens: number;
  maxTimerTokens: number;
  /** Global turn counter for memory fade / survey seeds. */
  turnIndex: number;
  /** When true, bystanders fog after fadeAfterTurns. */
  memoryFade: boolean;
  fadeAfterTurns: number;
  /** Card ids currently fogged (memory). */
  fadedIds: number[];
  /** Story pack chapter (1-based); 0 = none. */
  storyChapter: number;
  storyPackId: string | null;
  /** Whose key / survey is active for the current or next clue. */
  clueSeat: Seat;
  /** Sounding: card ids highlighted on the surveyor's private screen. */
  surveyIds: number[];
  /** Sounding: base survey size (usually 3; 4 after triangulation). */
  surveySize: number;
  /** Sounding: bystander id currently disguised in the survey (or null). */
  falseBearingId: number | null;
  /** Sounding: inject a false bearing on the next survey prepare. */
  falseBearingPending: boolean;
  /** Sounding: next survey should be size 4. */
  triangulationReady: boolean;
}

export interface RevealResult {
  state: GameState;
  revealedType: CardType;
  turnEnded: boolean;
  gameOver: boolean;
}

export function seatFromRole(role: Role): Seat | null {
  if (role === "player-a") return "a";
  if (role === "player-b") return "b";
  return null;
}

export function roleForSeat(seat: Seat): Role {
  return seat === "a" ? "player-a" : "player-b";
}

export function isCoopVariation(v: VariationId): boolean {
  return v === "duet" || v === "story" || v === "sounding";
}

export function isDualKeyVariation(v: VariationId): boolean {
  return v === "duet" || v === "story";
}

export function isSoundingVariation(v: VariationId): boolean {
  return v === "sounding";
}
