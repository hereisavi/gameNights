import { useCallback } from "react";
import { generateBoard } from "../engine/generateBoard";
import {
  endTurn,
  giveClue,
  remainingAgents,
  remainingFor,
  revealCard,
  toggleMemoryFade,
} from "../engine/rules";
import type {
  Clue,
  GameState,
  SessionMode,
  Team,
  VariationId,
} from "../engine/types";
import { isCoopVariation } from "../engine/types";
import { useRoomSync } from "@/lib/useRoomSync";

const GAME = "codenames" as const;

function boardOpts(variation: VariationId, storyChapter: number) {
  return {
    storyChapter: storyChapter || undefined,
    memoryFade: isCoopVariation(variation),
  };
}

/** True when the URL asks for a board the server row does not yet have. */
function urlWantsFreshBoard(
  existing: GameState,
  round: number,
  variation: VariationId,
  storyChapter: number
): boolean {
  if (existing.variation !== variation) return true;
  if ((existing.storyChapter || 0) !== (storyChapter || 0)) return true;
  if (round > existing.round) return true;
  return false;
}

/**
 * Codenames room sync — thin game layer over the shared rooms backend.
 */
export function useCodenamesGame(
  code: string,
  mode: SessionMode,
  round: number,
  variation: VariationId = "classic",
  storyChapter = 0,
  /** Only the room display creates / advances the board. */
  isAuthority = true
) {
  const roomCode = code.trim().toUpperCase();

  const { state, ready, syncError, apply } = useRoomSync<GameState>({
    game: GAME,
    code: roomCode,
    isHost: isAuthority,
    createState: () =>
      generateBoard(
        roomCode,
        mode,
        round,
        variation,
        boardOpts(variation, storyChapter)
      ),
    shouldReplace: (existing) =>
      urlWantsFreshBoard(existing, round, variation, storyChapter),
  });

  const onGiveClue = useCallback(
    (clue: Clue) => {
      if (!isAuthority) return;
      void apply((s) => giveClue(s, clue));
    },
    [apply, isAuthority]
  );

  const onReveal = useCallback(
    (cardId: number) => {
      if (!isAuthority) return;
      void apply((s) => revealCard(s, cardId).state);
    },
    [apply, isAuthority]
  );

  const onEndTurn = useCallback(() => {
    if (!isAuthority) return;
    void apply((s) => endTurn(s));
  }, [apply, isAuthority]);

  const onToggleMemory = useCallback(() => {
    if (!isAuthority) return;
    void apply((s) => toggleMemoryFade(s));
  }, [apply, isAuthority]);

  const scores = {
    red: state ? remainingFor(state, "red") : 0,
    blue: state ? remainingFor(state, "blue") : 0,
    agents: state ? remainingAgents(state) : 0,
  };

  return {
    state,
    ready,
    syncError,
    scores,
    onGiveClue,
    onReveal,
    onEndTurn,
    onToggleMemory,
  };
}

export function teamLabel(team: Team): string {
  return team === "red" ? "Crimson" : "Indigo";
}

export function variationLabel(id: VariationId): string {
  if (id === "duet") return "Duet";
  if (id === "sounding") return "Sounding";
  if (id === "pictures") return "Pictures";
  if (id === "story") return "Story";
  return "Classic";
}

export function seatLabel(seat: "a" | "b"): string {
  return seat === "a" ? "Player A" : "Player B";
}

export function howToPlayHash(variation: VariationId): string {
  if (variation === "duet") return "codenames-duet";
  if (variation === "sounding") return "codenames-sounding";
  if (variation === "story") return "codenames-story";
  if (variation === "pictures") return "codenames-pictures";
  return "codenames-classic";
}
