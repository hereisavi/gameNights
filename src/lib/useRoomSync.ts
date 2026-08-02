import { useCallback, useEffect, useRef, useState } from "react";
import {
  ensureRoom,
  fetchRoom,
  sleep,
  subscribeRoom,
  upsertRoom,
  type GameId,
  type RoomSnapshot,
} from "@/lib/rooms";

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export type UseRoomSyncOptions<T extends { code: string }> = {
  game: GameId;
  code: string;
  /** Host boots / advances the room; seats only subscribe. */
  isHost: boolean;
  /** Build initial state when no row exists (host only). */
  createState: () => T;
  /** Host: replace an existing row (new round, chapter, etc.). */
  shouldReplace?: (existing: T) => boolean;
  /** Backup poll interval ms. Default 2000. */
  pollMs?: number;
};

/**
 * Shared multiplayer room lifecycle for any game:
 * bootstrap → realtime + poll → apply(fn) with verify/retry.
 */
export function useRoomSync<T extends { code: string }>(
  options: UseRoomSyncOptions<T>
) {
  const {
    game,
    code,
    isHost,
    createState,
    shouldReplace,
    pollMs = 2000,
  } = options;
  const roomCode = code.trim().toUpperCase();

  const [state, setState] = useState<T | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const stateRef = useRef<T | null>(null);
  const updatedAtRef = useRef("");
  const applyingRef = useRef(0);
  const createStateRef = useRef(createState);
  const shouldReplaceRef = useRef(shouldReplace);
  createStateRef.current = createState;
  shouldReplaceRef.current = shouldReplace;
  stateRef.current = state;

  const acceptSnapshot = useCallback((snap: RoomSnapshot<T>) => {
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

  // Bootstrap
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      setReady(false);
      setSyncError(null);

      if (isHost) {
        const result = await ensureRoom<T>({
          game,
          code: roomCode,
          create: () => {
            const s = createStateRef.current();
            return { ...s, code: roomCode };
          },
          shouldReplace: shouldReplaceRef.current,
        });
        if (cancelled) return;
        if (!result.ok) {
          setSyncError(result.error);
          setReady(true);
          return;
        }
        acceptSnapshot(result.snapshot);
        setReady(true);
        return;
      }

      // Seat: retry fetch, then wait for host via poll/realtime
      let existing: RoomSnapshot<T> | null = null;
      for (let i = 0; i < 4; i++) {
        existing = await fetchRoom<T>(game, roomCode);
        if (cancelled) return;
        if (existing) break;
        if (i < 3) await sleep(250 * (i + 1));
      }
      if (cancelled) return;
      if (existing) acceptSnapshot(existing);
      setReady(true);
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [game, roomCode, isHost, acceptSnapshot]);

  // Realtime + backup poll
  useEffect(() => {
    let cancelled = false;

    const pull = async () => {
      const snap = await fetchRoom<T>(game, roomCode);
      if (!cancelled && snap) acceptSnapshot(snap);
    };

    const unsub = subscribeRoom<T>(
      game,
      roomCode,
      (snap) => {
        if (!cancelled) acceptSnapshot(snap);
      },
      (status) => {
        if (status === "SUBSCRIBED") void pull();
      }
    );

    void pull();
    const poll = window.setInterval(() => void pull(), pollMs);

    return () => {
      cancelled = true;
      unsub();
      window.clearInterval(poll);
    };
  }, [game, roomCode, pollMs, acceptSnapshot]);

  /**
   * Apply a pure state transition and persist with retry so concurrent
   * writers re-merge instead of silently dropping updates.
   */
  const apply = useCallback(
    async (fn: (s: T) => T): Promise<T | null> => {
      applyingRef.current += 1;
      try {
        for (let attempt = 0; attempt < 8; attempt++) {
          const snap = await fetchRoom<T>(game, roomCode);
          const latest = snap?.state ?? stateRef.current;
          if (!latest) return null;

          const next = fn(latest);
          if (sameJson(next, latest)) {
            if (snap) acceptSnapshot(snap);
            return latest;
          }

          setState(next);
          const ok = await upsertRoom(game, next);
          if (!ok.ok) {
            setSyncError(ok.error ?? "Failed to sync room. Try again.");
            await sleep(200 * (attempt + 1));
            continue;
          }
          if (ok.updatedAt) updatedAtRef.current = ok.updatedAt;

          const confirmed = await fetchRoom<T>(game, roomCode);
          if (!confirmed) return next;

          acceptSnapshot(confirmed);
          const merged = fn(confirmed.state);
          if (!sameJson(merged, confirmed.state)) {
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
    [game, roomCode, acceptSnapshot]
  );

  return {
    state,
    ready,
    syncError,
    setSyncError,
    apply,
    acceptSnapshot,
  };
}
