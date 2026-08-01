import { useCallback, useEffect, useState } from "react";
import { generateBoard } from "../engine/generateBoard";
import { endTurn, giveClue, remainingFor, revealCard } from "../engine/rules";
import type { Clue, GameState, SessionMode, Team } from "../engine/types";

export function useCodenamesGame(
  code: string,
  mode: SessionMode,
  round: number
) {
  const boardKey = code.trim().toUpperCase();
  const [state, setState] = useState<GameState>(() =>
    generateBoard(boardKey, mode, round)
  );

  useEffect(() => {
    setState(generateBoard(boardKey, mode, round));
  }, [boardKey, mode, round]);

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
