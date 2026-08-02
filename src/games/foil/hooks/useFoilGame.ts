import { useCallback } from "react";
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
import { useRoomSync } from "@/lib/useRoomSync";

const GAME = "foil" as const;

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
 * Foil room sync — thin game layer over the shared rooms backend.
 * New games should follow this pattern: engine + useRoomSync, no new tables.
 */
export function useFoilGame(
  code: string,
  categoryId: CategoryId | null,
  targetRounds: number,
  mode: TableMode,
  isDisplay: boolean
) {
  const roomCode = code.trim().toUpperCase();

  const { state, ready, syncError, apply } = useRoomSync<FoilState>({
    game: GAME,
    code: roomCode,
    isHost: Boolean(isDisplay && categoryId),
    createState: () =>
      createLobby(roomCode, categoryId!, targetRounds, mode),
  });

  const onAddPlayer = useCallback(
    async (name: string): Promise<Player | null> => {
      let joined: Player | null = null;
      const next = await apply((s) => {
        const result = addPlayer(s, name);
        joined = result.player;
        return result.state;
      });
      if (!joined || !next) return null;
      return next.players.find((p) => p.id === joined!.id) ?? null;
    },
    [apply]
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
