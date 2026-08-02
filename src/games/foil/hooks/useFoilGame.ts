import { useCallback, useEffect, useRef, useState } from "react";
import type { CategoryId } from "../data/categories";
import {
  addPlayer,
  advanceAfterReveal,
  createLobby,
  removePlayer,
  startGame,
  submitFoil,
  submitVote,
} from "../engine/rules";
import type { FoilState, Player } from "../engine/types";
import type { TableMode } from "@/games/session";

function syncKey(code: string) {
  return `gameden-foil:${code.trim().toUpperCase()}`;
}

function seatKey(code: string) {
  return `gameden-foil-seat:${code.trim().toUpperCase()}`;
}

function readSynced(key: string): FoilState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as FoilState;
  } catch {
    return null;
  }
}

function publish(key: string, state: FoilState) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  try {
    const bc = new BroadcastChannel(key);
    bc.postMessage(state);
    bc.close();
  } catch {
    /* ignore */
  }
}

export function readStoredSeat(code: string): string | null {
  try {
    return sessionStorage.getItem(seatKey(code));
  } catch {
    return null;
  }
}

export function writeStoredSeat(code: string, playerId: string) {
  try {
    sessionStorage.setItem(seatKey(code), playerId);
  } catch {
    /* ignore */
  }
}

/**
 * Any device may apply an action (join, foil, vote). We always merge against
 * the latest localStorage snapshot to reduce lost updates.
 */
export function useFoilGame(
  code: string,
  categoryId: CategoryId | null,
  targetRounds: number,
  mode: TableMode,
  /** Display creates the lobby if none exists yet. */
  isDisplay: boolean
) {
  const key = syncKey(code);
  const applyingRemote = useRef(false);

  const [state, setState] = useState<FoilState | null>(() => {
    const synced = readSynced(key);
    if (synced && synced.code === code.trim().toUpperCase()) return synced;
    if (isDisplay && categoryId) {
      return createLobby(code, categoryId, targetRounds, mode);
    }
    return null;
  });

  useEffect(() => {
    const synced = readSynced(key);
    if (synced && synced.code === code.trim().toUpperCase()) {
      applyingRemote.current = true;
      setState(synced);
      return;
    }
    if (isDisplay && categoryId) {
      setState(createLobby(code, categoryId, targetRounds, mode));
    }
  }, [code, categoryId, targetRounds, mode, key, isDisplay]);

  useEffect(() => {
    if (!state || applyingRemote.current) {
      applyingRemote.current = false;
      return;
    }
    publish(key, state);
  }, [state, key]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || !e.newValue) return;
      try {
        applyingRemote.current = true;
        setState(JSON.parse(e.newValue) as FoilState);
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
        applyingRemote.current = true;
        setState(ev.data as FoilState);
      };
    } catch {
      /* ignore */
    }

    const poll = window.setInterval(() => {
      const synced = readSynced(key);
      if (!synced) return;
      setState((prev) => {
        if (prev && JSON.stringify(synced) === JSON.stringify(prev)) return prev;
        applyingRemote.current = true;
        return synced;
      });
    }, 600);

    return () => {
      window.removeEventListener("storage", onStorage);
      bc?.close();
      window.clearInterval(poll);
    };
  }, [key]);

  const apply = useCallback(
    (fn: (s: FoilState) => FoilState) => {
      setState((prev) => {
        const base = readSynced(key) ?? prev;
        if (!base) return prev;
        const next = fn(base);
        publish(key, next);
        applyingRemote.current = true; // we already published
        return next;
      });
    },
    [key]
  );

  const onAddPlayer = useCallback(
    (name: string): Player | null => {
      const base = readSynced(key) ?? state;
      if (!base) return null;
      const { state: next, player } = addPlayer(base, name);
      if (!player) return null;
      publish(key, next);
      applyingRemote.current = true;
      setState(next);
      return player;
    },
    [key, state]
  );

  const onRemovePlayer = useCallback(
    (id: string) => {
      apply((s) => removePlayer(s, id));
    },
    [apply]
  );

  const onStart = useCallback(() => {
    apply((s) => startGame(s));
  }, [apply]);

  const onSubmitFoil = useCallback(
    (playerId: string, text: string) => {
      apply((s) => submitFoil(s, playerId, text));
    },
    [apply]
  );

  const onSubmitVote = useCallback(
    (playerId: string, optionId: string) => {
      apply((s) => submitVote(s, playerId, optionId));
    },
    [apply]
  );

  const onNextRound = useCallback(() => {
    apply((s) => advanceAfterReveal(s));
  }, [apply]);

  return {
    state,
    onAddPlayer,
    onRemovePlayer,
    onStart,
    onSubmitFoil,
    onSubmitVote,
    onNextRound,
  };
}
