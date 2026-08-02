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
  sleep,
  subscribeFoilRoom,
  upsertFoilRoom,
  type FoilRoomSnapshot,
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

function sameState(a: FoilState, b: FoilState): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Foil room sync via Supabase — any device can join with the room code
 * and stay in sync through Realtime postgres_changes + a backup poll.
 *
 * Parallel actions (votes/foils) use fetch→mutate→upsert→verify retries so
 * last-write-wins races re-merge instead of dropping another player's move.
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
  const stateRef = useRef<FoilState | null>(null);
  const updatedAtRef = useRef<string>("");
  const applyingRef = useRef(0);
  stateRef.current = state;

  const acceptSnapshot = useCallback((snap: FoilRoomSnapshot) => {
    // While we are mid-apply, skip older polls/echoes; the apply loop
    // verifies with its own fetches.
    if (applyingRef.current > 0 && snap.updatedAt < updatedAtRef.current) {
      return;
    }
    if (
      updatedAtRef.current &&
      snap.updatedAt < updatedAtRef.current &&
      stateRef.current
    ) {
      return;
    }
    updatedAtRef.current = snap.updatedAt;
    setState(snap.state);
  }, []);

  // Bootstrap: host creates room only if it truly does not exist yet.
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      setReady(false);
      setSyncError(null);

      let existing: FoilRoomSnapshot | null = null;
      for (let i = 0; i < 4; i++) {
        existing = await fetchFoilRoom(roomCode);
        if (cancelled) return;
        if (existing) break;
        if (i < 3) await sleep(250 * (i + 1));
      }
      if (cancelled) return;

      if (existing) {
        acceptSnapshot(existing);
        setReady(true);
        return;
      }

      if (isDisplay && categoryId) {
        const lobby = createLobby(roomCode, categoryId, targetRounds, mode);
        const result = await upsertFoilRoom(lobby);
        if (cancelled) return;
        if (!result.ok) {
          // Someone else may have created it between our checks
          const raced = await fetchFoilRoom(roomCode);
          if (raced) {
            acceptSnapshot(raced);
            setReady(true);
            return;
          }
          setSyncError(
            result.error ??
              "Could not create room in Supabase. Check the table + RLS."
          );
          setReady(true);
          return;
        }
        updatedAtRef.current = result.updatedAt ?? new Date().toISOString();
        setState(lobby);
        setReady(true);
        return;
      }

      // Player: room not up yet — UI waits; poll/realtime will fill in.
      setReady(true);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [roomCode, categoryId, targetRounds, mode, isDisplay, acceptSnapshot]);

  // Realtime + backup poll (always — not only while waiting for host)
  useEffect(() => {
    let cancelled = false;

    const pull = async () => {
      const snap = await fetchFoilRoom(roomCode);
      if (!cancelled && snap) acceptSnapshot(snap);
    };

    const unsub = subscribeFoilRoom(
      roomCode,
      (snap) => {
        if (!cancelled) acceptSnapshot(snap);
      },
      (status) => {
        if (status === "SUBSCRIBED") void pull();
      }
    );

    void pull();
    const poll = window.setInterval(() => void pull(), 2000);

    return () => {
      cancelled = true;
      unsub();
      window.clearInterval(poll);
    };
  }, [roomCode, acceptSnapshot]);

  const apply = useCallback(
    async (fn: (s: FoilState) => FoilState): Promise<FoilState | null> => {
      applyingRef.current += 1;
      try {
        for (let attempt = 0; attempt < 8; attempt++) {
          const snap = await fetchFoilRoom(roomCode);
          const latest = snap?.state ?? stateRef.current;
          if (!latest) return null;

          const next = fn(latest);
          if (sameState(next, latest)) {
            if (snap) acceptSnapshot(snap);
            return latest;
          }

          setState(next);
          const ok = await upsertFoilRoom(next);
          if (!ok.ok) {
            setSyncError(ok.error ?? "Failed to sync room. Try again.");
            await sleep(200 * (attempt + 1));
            continue;
          }

          if (ok.updatedAt) updatedAtRef.current = ok.updatedAt;

          // Verify — another device may have overwritten us.
          const confirmed = await fetchFoilRoom(roomCode);
          if (!confirmed) return next;

          acceptSnapshot(confirmed);
          const merged = fn(confirmed.state);
          if (!sameState(merged, confirmed.state)) {
            // Our change (or another concurrent one) still needs applying.
            await sleep(40 * (attempt + 1));
            continue;
          }
          setSyncError(null);
          return confirmed.state;
        }

        setSyncError("Could not sync after several tries. Reload if needed.");
        return stateRef.current;
      } finally {
        applyingRef.current -= 1;
      }
    },
    [roomCode, acceptSnapshot]
  );

  const onAddPlayer = useCallback(
    async (name: string): Promise<Player | null> => {
      applyingRef.current += 1;
      try {
        for (let attempt = 0; attempt < 8; attempt++) {
          const snap = await fetchFoilRoom(roomCode);
          const latest = snap?.state ?? stateRef.current;
          if (!latest) return null;

          const { state: next, player } = addPlayer(latest, name);
          if (!player) return null;

          setState(next);
          const ok = await upsertFoilRoom(next);
          if (!ok.ok) {
            setSyncError(ok.error ?? "Could not join room.");
            await sleep(200 * (attempt + 1));
            continue;
          }
          if (ok.updatedAt) updatedAtRef.current = ok.updatedAt;

          const confirmed = await fetchFoilRoom(roomCode);
          if (!confirmed) return player;

          acceptSnapshot(confirmed);
          if (confirmed.state.players.some((p) => p.id === player.id)) {
            setSyncError(null);
            return player;
          }
          // Name may have been taken in a race — stop if still can't add.
          const retry = addPlayer(confirmed.state, name);
          if (!retry.player) return null;
          await sleep(40 * (attempt + 1));
        }
        return null;
      } finally {
        applyingRef.current -= 1;
      }
    },
    [roomCode, acceptSnapshot]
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
