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
import {
  fetchFoilRoom,
  subscribeFoilRoom,
  upsertFoilRoom,
} from "../sync/rooms";

function seatKey(code: string) {
  return `gameden-foil-seat:${code.trim().toUpperCase()}`;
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
 * Foil room sync via Supabase — any device can join with the room code
 * and stay in sync through Realtime postgres_changes.
 */
export function useFoilGame(
  code: string,
  categoryId: CategoryId | null,
  targetRounds: number,
  mode: TableMode,
  isDisplay: boolean
) {
  const roomCode = code.trim().toUpperCase();
  const [state, setState] = useState<FoilState | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const ignoreNextRemote = useRef(false);
  const stateRef = useRef<FoilState | null>(null);
  stateRef.current = state;

  // Bootstrap: host creates room; phones wait for it
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      setReady(false);
      setSyncError(null);

      const existing = await fetchFoilRoom(roomCode);
      if (cancelled) return;

      if (existing) {
        setState(existing);
        setReady(true);
        return;
      }

      if (isDisplay && categoryId) {
        const lobby = createLobby(roomCode, categoryId, targetRounds, mode);
        const result = await upsertFoilRoom(lobby);
        if (cancelled) return;
        if (!result.ok) {
          setSyncError(
            result.error ??
              "Could not create room in Supabase. Check the table + RLS."
          );
          setReady(true);
          return;
        }
        ignoreNextRemote.current = true;
        setState(lobby);
        setReady(true);
        return;
      }

      // Player: keep polling until host opens the board
      setReady(true);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [roomCode, categoryId, targetRounds, mode, isDisplay]);

  // Realtime + light poll while waiting for host
  useEffect(() => {
    const unsub = subscribeFoilRoom(roomCode, (next) => {
      if (ignoreNextRemote.current) {
        ignoreNextRemote.current = false;
        return;
      }
      setState(next);
    });

    const poll = window.setInterval(() => {
      void (async () => {
        if (stateRef.current) return;
        const row = await fetchFoilRoom(roomCode);
        if (row) setState(row);
      })();
    }, 1500);

    return () => {
      unsub();
      window.clearInterval(poll);
    };
  }, [roomCode]);

  const apply = useCallback(
    async (fn: (s: FoilState) => FoilState): Promise<FoilState | null> => {
      const latest = (await fetchFoilRoom(roomCode)) ?? stateRef.current;
      if (!latest) return null;
      const next = fn(latest);
      ignoreNextRemote.current = true;
      setState(next);
      const ok = await upsertFoilRoom(next);
      if (!ok.ok) {
        setSyncError(ok.error ?? "Failed to sync room. Try again.");
        // Re-fetch truth
        const again = await fetchFoilRoom(roomCode);
        if (again) setState(again);
        return null;
      }
      return next;
    },
    [roomCode]
  );

  const onAddPlayer = useCallback(
    async (name: string): Promise<Player | null> => {
      const latest = (await fetchFoilRoom(roomCode)) ?? stateRef.current;
      if (!latest) return null;
      const { state: next, player } = addPlayer(latest, name);
      if (!player) return null;
      ignoreNextRemote.current = true;
      setState(next);
      const ok = await upsertFoilRoom(next);
      if (!ok.ok) {
        setSyncError(ok.error ?? "Could not join room.");
        return null;
      }
      return player;
    },
    [roomCode]
  );

  const onRemovePlayer = useCallback(
    (id: string) => {
      void apply((s) => removePlayer(s, id));
    },
    [apply]
  );

  const onStart = useCallback(() => {
    void apply((s) => startGame(s));
  }, [apply]);

  const onSubmitFoil = useCallback(
    (playerId: string, text: string) => {
      void apply((s) => submitFoil(s, playerId, text));
    },
    [apply]
  );

  const onSubmitVote = useCallback(
    (playerId: string, optionId: string) => {
      void apply((s) => submitVote(s, playerId, optionId));
    },
    [apply]
  );

  const onNextRound = useCallback(() => {
    void apply((s) => advanceAfterReveal(s));
  }, [apply]);

  return {
    state,
    ready,
    syncError,
    onAddPlayer,
    onRemovePlayer,
    onStart,
    onSubmitFoil,
    onSubmitVote,
    onNextRound,
  };
}
