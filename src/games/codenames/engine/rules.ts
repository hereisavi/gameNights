import type { CardType, Clue, GameState, RevealResult, Team } from "./types";
import { generateBoard } from "./generateBoard";

function countUnrevealed(state: GameState, team: Team): number {
  return state.cards.filter((c) => c.type === team && !c.revealed).length;
}

function opposite(team: Team): Team {
  return team === "red" ? "blue" : "red";
}

function checkWinAfterReveal(
  next: GameState,
  revealedType: CardType,
  guessingTeam: Team | null
): RevealResult | null {
  if (revealedType === "assassin") {
    return {
      state: {
        ...next,
        phase: "ended",
        winner: "assassin-loss",
        losingTeam: guessingTeam,
        guessesRemaining: 0,
        clue: null,
      },
      revealedType,
      turnEnded: true,
      gameOver: true,
    };
  }

  if (countUnrevealed(next, "red") === 0) {
    return {
      state: {
        ...next,
        phase: "ended",
        winner: "red",
        losingTeam: "blue",
        guessesRemaining: 0,
        clue: null,
      },
      revealedType,
      turnEnded: true,
      gameOver: true,
    };
  }

  if (countUnrevealed(next, "blue") === 0) {
    return {
      state: {
        ...next,
        phase: "ended",
        winner: "blue",
        losingTeam: "red",
        guessesRemaining: 0,
        clue: null,
      },
      revealedType,
      turnEnded: true,
      gameOver: true,
    };
  }

  return null;
}

export function giveClue(state: GameState, clue: Clue): GameState {
  if (state.mode === "local") return state;
  if (state.phase === "ended" || state.phase !== "clue") return state;
  const word = clue.word.trim().toUpperCase();
  const number = Math.max(0, Math.min(9, Math.floor(clue.number)));
  if (!word) return state;

  return {
    ...state,
    phase: "guess",
    clue: { word, number },
    guessesRemaining: number === 0 ? 25 : number + 1,
    clueLog: [...state.clueLog, { word, number, team: state.turn }],
  };
}

export function endTurn(state: GameState): GameState {
  if (state.mode === "local" || state.phase === "ended") return state;
  return {
    ...state,
    turn: opposite(state.turn),
    phase: "clue",
    clue: null,
    guessesRemaining: 0,
  };
}

export function revealCard(state: GameState, cardId: number): RevealResult {
  if (state.phase === "ended" || state.winner) {
    return { state, revealedType: "bystander", turnEnded: false, gameOver: false };
  }

  // Remote structured play: only during guess phase
  if (state.mode === "remote" && state.phase !== "guess") {
    return { state, revealedType: "bystander", turnEnded: false, gameOver: false };
  }

  // Local free play: any time while playing
  if (state.mode === "local" && state.phase !== "play") {
    return { state, revealedType: "bystander", turnEnded: false, gameOver: false };
  }

  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.revealed) {
    return { state, revealedType: "bystander", turnEnded: false, gameOver: false };
  }

  const cards = state.cards.map((c) =>
    c.id === cardId ? { ...c, revealed: true } : c
  );
  let next: GameState = { ...state, cards };
  const revealedType: CardType = card.type;

  const ended = checkWinAfterReveal(
    next,
    revealedType,
    state.mode === "remote" ? state.turn : null
  );
  if (ended) return ended;

  // Local: just reveal — no turn machine
  if (state.mode === "local") {
    return { state: next, revealedType, turnEnded: false, gameOver: false };
  }

  const isOwn = card.type === state.turn;
  const guessesRemaining = next.guessesRemaining - 1;
  let turnEnded = false;

  if (!isOwn || guessesRemaining <= 0) {
    turnEnded = true;
    next = endTurn({ ...next, guessesRemaining: 0 });
  } else {
    next = { ...next, guessesRemaining };
  }

  return { state: next, revealedType, turnEnded, gameOver: false };
}

export function remainingFor(state: GameState, team: Team): number {
  return countUnrevealed(state, team);
}

export function newGameFromCode(
  code: string,
  mode: GameState["mode"],
  round = 1,
  variation: GameState["variation"] = "classic"
): GameState {
  return generateBoard(code, mode, round, variation);
}
