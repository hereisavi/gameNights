import { useCallback, useEffect, useState } from "react";
import { generateBoard } from "../engine/generateBoard";
import { endTurn, giveClue, remainingFor, revealCard } from "../engine/rules";
import type {
  Clue,
  GameState,
  SessionMode,
  Team,
  VariationId,
} from "../engine/types";

export function useCodenamesGame(
  code: string,
  mode: SessionMode,
  round: number,
  variation: VariationId = "classic"
) {
  const boardKey = code.trim().toUpperCase();
  const [state, setState] = useState<GameState>(() =>
    generateBoard(boardKey, mode, round, variation)
  );

  useEffect(() => {
    setState(generateBoard(boardKey, mode, round, variation));
  }, [boardKey, mode, round, variation]);

  const onGiveClue = useCallback((clue: Clue) => {
    setState((s) => giveClue(s, clue));
  }, []);

  const onReveal = useCallback((cardId: number) => {
    setState((s) => revealCard(s, cardId).state);
  }, []);

  const onEndTurn = useCallback(() => {
    setState((s) => endTurn(s));
  }, []);

  const scores = {
    red: remainingFor(state, "red"),
    blue: remainingFor(state, "blue"),
  };

  return {
    state,
    scores,
    onGiveClue,
    onReveal,
    onEndTurn,
  };
}

export function teamLabel(team: Team): string {
  return team === "red" ? "Crimson" : "Indigo";
}

export function variationLabel(id: VariationId): string {
  if (id === "duet") return "Two player";
  if (id === "pictures") return "Pictures";
  return "Classic";
}
