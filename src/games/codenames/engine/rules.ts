import {
  keyTypeForSeat,
  prepareSoundingSurvey,
} from "./generateBoard";
import type {
  CardType,
  Clue,
  GameState,
  RevealResult,
  Seat,
  Team,
} from "./types";
import {
  isCoopVariation,
  isDualKeyVariation,
  isSoundingVariation,
} from "./types";

function isCoop(state: GameState): boolean {
  return isCoopVariation(state.variation);
}

function oppositeSeat(seat: Seat): Seat {
  return seat === "a" ? "b" : "a";
}

function opposite(team: Team): Team {
  return team === "red" ? "blue" : "red";
}

/** Agents still needed: dual-key union, or shared agent type. */
function countUnrevealedAgents(state: GameState): number {
  if (isDualKeyVariation(state.variation)) {
    return state.cards.filter(
      (c) =>
        !c.revealed &&
        (c.sideA === "agent" || c.sideB === "agent")
    ).length;
  }
  return state.cards.filter((c) => c.type === "agent" && !c.revealed).length;
}

function countUnrevealed(state: GameState, team: Team): number {
  return state.cards.filter((c) => c.type === team && !c.revealed).length;
}

function applyMemoryFade(state: GameState): GameState {
  if (!state.memoryFade) return state;
  const fadedIds = [...state.fadedIds];
  for (const card of state.cards) {
    if (
      card.revealed &&
      card.type === "bystander" &&
      card.revealedOnTurn !== undefined &&
      state.turnIndex - card.revealedOnTurn >= state.fadeAfterTurns &&
      !fadedIds.includes(card.id)
    ) {
      fadedIds.push(card.id);
    }
  }
  return { ...state, fadedIds };
}

function appendContact(state: GameState, cardId: number): GameState {
  if (state.clueLog.length === 0) {
    return {
      ...state,
      clueLog: [
        {
          word: state.clue?.word ?? "·",
          number: state.clue?.number ?? 0,
          team: isCoop(state) ? undefined : state.turn,
          seat: isCoop(state) ? state.clueSeat : undefined,
          contactedIds: [cardId],
        },
      ],
    };
  }
  const log = [...state.clueLog];
  const last = {
    ...log[log.length - 1]!,
    contactedIds: [...log[log.length - 1]!.contactedIds],
  };
  if (
    state.clue &&
    last.word === state.clue.word &&
    last.number === state.clue.number
  ) {
    last.contactedIds.push(cardId);
    log[log.length - 1] = last;
    return { ...state, clueLog: log };
  }
  if (!state.clue && last.word === "·") {
    last.contactedIds.push(cardId);
    log[log.length - 1] = last;
    return { ...state, clueLog: log };
  }
  log.push({
    word: state.clue?.word ?? "·",
    number: state.clue?.number ?? 0,
    team: isCoop(state) ? undefined : state.turn,
    seat: isCoop(state) ? state.clueSeat : undefined,
    contactedIds: [cardId],
  });
  return { ...state, clueLog: log };
}

export function seatLabel(seat: Seat): string {
  return seat === "a" ? "Player A" : "Player B";
}

/**
 * Same-floor coop: no typed clue. First tap (or this helper) opens a spoken
 * clue window — spends one timer, then guessing proceeds by touch.
 */
export function beginSpokenClue(state: GameState): GameState | null {
  if (!isCoop(state) || state.mode !== "local") return null;
  if (state.phase === "ended" || state.phase === "guess") return null;
  if (state.timerTokens <= 0) return null;

  const dual = isDualKeyVariation(state.variation);
  const guessesRemaining = dual
    ? 25
    : Math.max(1, state.surveyIds.length || state.surveySize || 3);
  const number = dual ? 0 : guessesRemaining;

  return {
    ...state,
    timerTokens: state.timerTokens - 1,
    phase: "guess",
    clue: { word: "·", number },
    guessesRemaining,
    clueLog: [
      ...state.clueLog,
      {
        word: "·",
        number,
        seat: state.clueSeat,
        contactedIds: [],
      },
    ],
  };
}

export function giveClue(state: GameState, clue: Clue): GameState {
  if (state.phase === "ended") return state;
  // Shared board: clues are spoken — never typed on the host screen
  if (state.mode === "local") return state;

  if (state.mode === "remote" && !isCoop(state) && state.phase !== "clue") {
    return state;
  }
  if (isCoop(state) && state.phase === "guess") return state;
  if (isCoop(state) && state.phase !== "clue") {
    return state;
  }

  const word = clue.word.trim().toUpperCase();
  const number = Math.max(0, Math.min(9, Math.floor(clue.number)));
  if (!word) return state;

  const entry = {
    word,
    number,
    team: isCoop(state) ? undefined : state.turn,
    seat: isCoop(state) ? state.clueSeat : undefined,
    contactedIds: [] as number[],
  };

  if (isCoop(state)) {
    if (state.timerTokens <= 0) return state;
    const tokens = state.timerTokens - 1;
    const dual = isDualKeyVariation(state.variation);
    const guessesRemaining = dual
      ? 25
      : number === 0
        ? 25
        : number;

    return {
      ...state,
      timerTokens: tokens,
      phase: "guess",
      clue: { word, number },
      guessesRemaining,
      clueLog: [...state.clueLog, entry],
    };
  }

  return {
    ...state,
    phase: "guess",
    clue: { word, number },
    guessesRemaining: number === 0 ? 25 : number,
    clueLog: [...state.clueLog, entry],
  };
}

function finishCoopGuessing(
  state: GameState,
  opts?: { triangulation?: boolean }
): GameState {
  let next: GameState = {
    ...state,
    turnIndex: state.turnIndex + 1,
    clueSeat: oppositeSeat(state.clueSeat),
    phase: state.mode === "local" ? "play" : "clue",
    clue: null,
    guessesRemaining: 0,
    surveyIds: [],
    falseBearingId: null,
    triangulationReady:
      isSoundingVariation(state.variation) && !!opts?.triangulation,
  };
  next = applyMemoryFade(next);
  if (isSoundingVariation(next.variation)) {
    next = prepareSoundingSurvey(next);
  }
  if (next.timerTokens <= 0) {
    return { ...next, phase: "ended", winner: "coop-loss" };
  }
  return next;
}

export function endTurn(state: GameState): GameState {
  if (state.phase === "ended") return state;

  if (isCoop(state)) {
    if (state.phase === "guess") {
      return finishCoopGuessing(state);
    }
    return state;
  }

  if (state.mode === "local") return state;
  return {
    ...state,
    turn: opposite(state.turn),
    turnIndex: state.turnIndex + 1,
    phase: "clue",
    clue: null,
    guessesRemaining: 0,
  };
}

export function toggleMemoryFade(state: GameState): GameState {
  return { ...state, memoryFade: !state.memoryFade, fadedIds: [] };
}

export function revealCard(state: GameState, cardId: number): RevealResult {
  if (state.phase === "ended" || state.winner) {
    return {
      state,
      revealedType: "bystander",
      turnEnded: false,
      gameOver: false,
    };
  }

  // Same-floor coop: first tap opens a spoken clue window (burns a timer)
  if (
    isCoop(state) &&
    state.mode === "local" &&
    state.phase === "play"
  ) {
    const opened = beginSpokenClue(state);
    if (!opened) {
      return {
        state,
        revealedType: "bystander",
        turnEnded: false,
        gameOver: false,
      };
    }
    state = opened;
  }

  if (isCoop(state) && state.phase !== "guess") {
    return {
      state,
      revealedType: "bystander",
      turnEnded: false,
      gameOver: false,
    };
  }

  if (!isCoop(state) && state.mode === "remote" && state.phase !== "guess") {
    return {
      state,
      revealedType: "bystander",
      turnEnded: false,
      gameOver: false,
    };
  }

  if (!isCoop(state) && state.mode === "local" && state.phase !== "play") {
    return {
      state,
      revealedType: "bystander",
      turnEnded: false,
      gameOver: false,
    };
  }

  const card = state.cards.find((c) => c.id === cardId);
  if (!card || card.revealed) {
    return {
      state,
      revealedType: "bystander",
      turnEnded: false,
      gameOver: false,
    };
  }

  const revealedType: CardType = isDualKeyVariation(state.variation)
    ? keyTypeForSeat(card, state.clueSeat)
    : card.type;

  const cards = state.cards.map((c) =>
    c.id === cardId
      ? {
          ...c,
          revealed: true,
          revealedOnTurn: state.turnIndex,
          type: revealedType,
        }
      : c
  );
  let next: GameState = { ...state, cards };

  if (isCoop(state)) {
    if (revealedType === "assassin") {
      return {
        state: {
          ...next,
          phase: "ended",
          winner: "assassin-loss",
          guessesRemaining: 0,
          clue: null,
          surveyIds: [],
        },
        revealedType,
        turnEnded: true,
        gameOver: true,
      };
    }

    if (revealedType === "agent") {
      next = appendContact(next, cardId);
      if (countUnrevealedAgents(next) === 0) {
        return {
          state: {
            ...next,
            phase: "ended",
            winner: "coop-win",
            guessesRemaining: 0,
            clue: null,
            surveyIds: [],
          },
          revealedType,
          turnEnded: true,
          gameOver: true,
        };
      }

      if (isDualKeyVariation(state.variation)) {
        return {
          state: next,
          revealedType,
          turnEnded: false,
          gameOver: false,
        };
      }

      const guessesRemaining = next.guessesRemaining - 1;
      if (guessesRemaining <= 0) {
        const clueNum = state.clue?.number ?? 0;
        const last = next.clueLog[next.clueLog.length - 1];
        const hits = last?.contactedIds.length ?? 0;
        const triangulation =
          clueNum > 0 && hits === clueNum && !state.falseBearingId;
        return {
          state: finishCoopGuessing(
            { ...next, guessesRemaining: 0 },
            { triangulation }
          ),
          revealedType,
          turnEnded: true,
          gameOver: false,
        };
      }
      return {
        state: { ...next, guessesRemaining },
        revealedType,
        turnEnded: false,
        gameOver: false,
      };
    }

    next = finishCoopGuessing(next);
    if (next.phase === "ended") {
      return {
        state: next,
        revealedType,
        turnEnded: true,
        gameOver: true,
      };
    }
    return { state: next, revealedType, turnEnded: true, gameOver: false };
  }

  if (revealedType === "assassin") {
    return {
      state: {
        ...next,
        phase: "ended",
        winner: "assassin-loss",
        losingTeam: state.mode === "remote" ? state.turn : null,
        guessesRemaining: 0,
        clue: null,
      },
      revealedType,
      turnEnded: true,
      gameOver: true,
    };
  }

  if (revealedType === "red" || revealedType === "blue") {
    next = appendContact(next, cardId);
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

  if (state.mode === "local") {
    return { state: next, revealedType, turnEnded: false, gameOver: false };
  }

  const guessesRemaining = next.guessesRemaining - 1;
  if (guessesRemaining <= 0) {
    return {
      state: endTurn({ ...next, guessesRemaining: 0 }),
      revealedType,
      turnEnded: true,
      gameOver: false,
    };
  }

  return {
    state: { ...next, guessesRemaining },
    revealedType,
    turnEnded: false,
    gameOver: false,
  };
}

export function remainingFor(state: GameState, team: Team): number {
  return countUnrevealed(state, team);
}

export function remainingAgents(state: GameState): number {
  return countUnrevealedAgents(state);
}
