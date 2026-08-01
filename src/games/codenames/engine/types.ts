export type Team = "red" | "blue";
export type CardType = Team | "bystander" | "assassin";

export type Role = "display" | "spymaster";
export type SessionMode = "local" | "remote";
export type VariationId = "classic" | "duet" | "pictures";

export interface Card {
  id: number;
  word: string;
  type: CardType;
  revealed: boolean;
}

export interface Clue {
  word: string;
  number: number;
}

export type GamePhase = "clue" | "guess" | "play" | "ended";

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
  winner: Team | "assassin-loss" | null;
  losingTeam: Team | null;
  clueLog: Array<Clue & { team: Team }>;
}

export interface RevealResult {
  state: GameState;
  revealedType: CardType;
  turnEnded: boolean;
  gameOver: boolean;
}
