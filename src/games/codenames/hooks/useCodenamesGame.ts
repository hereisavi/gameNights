import { useCallback, useEffect, useRef, useState } from "react";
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

function syncKey(
  code: string,
  round: number,
  variation: VariationId,
  chapter: number
) {
  return `gameden-cn:${code}:${round}:${variation}:${chapter || 0}`;
}

function readSynced(key: string): GameState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function useCodenamesGame(
  code: string,
  mode: SessionMode,
  round: number,
  variation: VariationId = "classic",
  storyChapter = 0,
  /** Only the room display publishes authoritative state. */
  isAuthority = true
) {
  const boardKey = code.trim().toUpperCase();
  const key = syncKey(boardKey, round, variation, storyChapter);
  const skipNextWrite = useRef(false);

  const [state, setState] = useState<GameState>(() => {
    const synced = readSynced(key);
    if (
      synced &&
      synced.code === boardKey &&
      synced.round === round &&
      synced.variation === variation
    ) {
      return synced;
    }
    return generateBoard(boardKey, mode, round, variation, {
      storyChapter: storyChapter || undefined,
    });
  });

  useEffect(() => {
    const synced = readSynced(key);
    if (
      synced &&
      synced.code === boardKey &&
      synced.round === round &&
      synced.variation === variation
    ) {
      skipNextWrite.current = true;
      setState(synced);
      return;
    }
    setState(
      generateBoard(boardKey, mode, round, variation, {
        storyChapter: storyChapter || undefined,
        memoryFade: isCoopVariation(variation),
      })
    );
  }, [boardKey, mode, round, variation, storyChapter, key]);

  // Persist + broadcast so seat phones / tabs stay aligned (same browser profile).
  useEffect(() => {
    if (!isAuthority) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore quota */
    }
    try {
      const bc = new BroadcastChannel(key);
      bc.postMessage(state);
      bc.close();
    } catch {
      /* ignore */
    }
  }, [state, key, isAuthority]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || !e.newValue) return;
      try {
        skipNextWrite.current = true;
        setState(JSON.parse(e.newValue) as GameState);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(key);
      bc.onmessage = (ev) => {
        if (!ev.data) return;
        skipNextWrite.current = true;
        setState(ev.data as GameState);
      };
    } catch {
      /* ignore */
    }

    // Non-authority seats poll storage in case BroadcastChannel is unavailable
    let poll: number | undefined;
    if (!isAuthority) {
      poll = window.setInterval(() => {
        const synced = readSynced(key);
        if (!synced) return;
        setState((prev) => {
          if (
            synced.turnIndex === prev.turnIndex &&
            synced.phase === prev.phase &&
            synced.timerTokens === prev.timerTokens &&
            synced.clueSeat === prev.clueSeat &&
            synced.guessesRemaining === prev.guessesRemaining &&
            JSON.stringify(synced.cards) === JSON.stringify(prev.cards)
          ) {
            return prev;
          }
          skipNextWrite.current = true;
          return synced;
        });
      }, 800);
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      bc?.close();
      if (poll) window.clearInterval(poll);
    };
  }, [key, isAuthority]);

  const onGiveClue = useCallback((clue: Clue) => {
    setState((s) => giveClue(s, clue));
  }, []);

  const onReveal = useCallback((cardId: number) => {
    setState((s) => revealCard(s, cardId).state);
  }, []);

  const onEndTurn = useCallback(() => {
    setState((s) => endTurn(s));
  }, []);

  const onToggleMemory = useCallback(() => {
    setState((s) => toggleMemoryFade(s));
  }, []);

  const scores = {
    red: remainingFor(state, "red"),
    blue: remainingFor(state, "blue"),
    agents: remainingAgents(state),
  };

  return {
    state,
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
