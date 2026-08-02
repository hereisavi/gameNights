import { supabase } from "@/lib/supabase";

/**
 * Free-form game id stored on every room row.
 * Add a new game by using a new string — no DB migration required.
 */
export type GameId = "foil" | "codenames" | (string & {});

export const KNOWN_GAMES = ["foil", "codenames"] as const;

const MISSING_BACKEND =
  "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.";

export type RoomSnapshot<T> = {
  code: string;
  game: GameId;
  state: T;
  updatedAt: string;
};

export type UpsertResult = {
  ok: boolean;
  error?: string;
  updatedAt?: string;
};

export type RealtimeStatus =
  | "SUBSCRIBED"
  | "TIMED_OUT"
  | "CLOSED"
  | "CHANNEL_ERROR";

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms));
}

/** Load one room for a given game + code. */
export async function fetchRoom<T>(
  game: GameId,
  code: string
): Promise<RoomSnapshot<T> | null> {
  if (!supabase) return null;

  const normalized = normalizeRoomCode(code);
  const { data, error } = await supabase
    .from("rooms")
    .select("code, game, state, updated_at")
    .eq("code", normalized)
    .eq("game", game)
    .maybeSingle();

  if (error) {
    console.error(`[rooms:${game}] fetch`, error.message);
    return null;
  }
  if (!data?.state) return null;

  return {
    code: normalized,
    game,
    state: data.state as T,
    updatedAt: (data.updated_at as string) ?? new Date(0).toISOString(),
  };
}

/**
 * Look up a room by code alone (any game).
 * Useful for a future unified join screen.
 */
export async function fetchRoomByCode<T = unknown>(
  code: string
): Promise<RoomSnapshot<T> | null> {
  if (!supabase) return null;

  const normalized = normalizeRoomCode(code);
  const { data, error } = await supabase
    .from("rooms")
    .select("code, game, state, updated_at")
    .eq("code", normalized)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[rooms] fetch by code", error.message);
    return null;
  }
  if (!data?.state) return null;

  return {
    code: normalized,
    game: data.game as GameId,
    state: data.state as T,
    updatedAt: (data.updated_at as string) ?? new Date(0).toISOString(),
  };
}

/** Insert or replace the room row for (code, game). */
export async function upsertRoom<T extends { code: string }>(
  game: GameId,
  state: T
): Promise<UpsertResult> {
  if (!supabase) return { ok: false, error: MISSING_BACKEND };

  const updatedAt = new Date().toISOString();
  const code = normalizeRoomCode(state.code);
  const row = {
    code,
    game,
    state: { ...state, code },
    updated_at: updatedAt,
  };

  // Avoid PostgREST ON CONFLICT — it requires a matching unique index and
  // fails loudly when the DB schema lags the app. Update-then-insert works
  // with PK (code, game) or legacy PK (code).
  const { data: updated, error: updateError } = await supabase
    .from("rooms")
    .update(row)
    .eq("code", code)
    .eq("game", game)
    .select("code");

  if (updateError) {
    console.error(`[rooms:${game}] update`, updateError);
    return { ok: false, error: updateError.message };
  }
  if (updated && updated.length > 0) return { ok: true, updatedAt };

  const { error: insertError } = await supabase.from("rooms").insert(row);
  if (!insertError) return { ok: true, updatedAt };

  // Race: another client inserted first — retry update once.
  if (/duplicate|unique/i.test(insertError.message)) {
    const { data: retried, error: retryError } = await supabase
      .from("rooms")
      .update(row)
      .eq("code", code)
      .eq("game", game)
      .select("code");
    if (!retryError && retried && retried.length > 0) {
      return { ok: true, updatedAt };
    }
  }

  console.error(`[rooms:${game}] insert`, insertError);
  return { ok: false, error: insertError.message };
}

/**
 * Host bootstrap: use existing row, or create one.
 * `shouldReplace` lets a host advance a round without a new code.
 */
export async function ensureRoom<T extends { code: string }>(options: {
  game: GameId;
  code: string;
  create: () => T;
  shouldReplace?: (existing: T) => boolean;
  /** Fetch retries before treating the room as missing. */
  fetchAttempts?: number;
}): Promise<
  | { ok: true; snapshot: RoomSnapshot<T>; created: boolean }
  | { ok: false; error: string }
> {
  const {
    game,
    code,
    create,
    shouldReplace,
    fetchAttempts = 4,
  } = options;
  const normalized = normalizeRoomCode(code);

  let existing: RoomSnapshot<T> | null = null;
  for (let i = 0; i < fetchAttempts; i++) {
    existing = await fetchRoom<T>(game, normalized);
    if (existing) break;
    if (i < fetchAttempts - 1) await sleep(250 * (i + 1));
  }

  if (existing && !shouldReplace?.(existing.state)) {
    return { ok: true, snapshot: existing, created: false };
  }

  const next = { ...create(), code: normalized };
  const result = await upsertRoom(game, next);
  if (!result.ok) {
    const raced = await fetchRoom<T>(game, normalized);
    if (raced) return { ok: true, snapshot: raced, created: false };
    return {
      ok: false,
      error:
        result.error ??
        "Could not create room. Check Supabase rooms table + RLS.",
    };
  }

  return {
    ok: true,
    snapshot: {
      code: normalized,
      game,
      state: next,
      updatedAt: result.updatedAt ?? new Date().toISOString(),
    },
    created: true,
  };
}

/** Realtime subscription for one (game, code) room. */
export function subscribeRoom<T>(
  game: GameId,
  code: string,
  onSnapshot: (snap: RoomSnapshot<T>) => void,
  onStatus?: (status: RealtimeStatus) => void
): () => void {
  if (!supabase) return () => {};

  const normalized = normalizeRoomCode(code);
  const channel = supabase
    .channel(`room:${game}:${normalized}:${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "rooms",
        filter: `code=eq.${normalized}`,
      },
      (payload) => {
        const row = payload.new as {
          code?: string;
          game?: string;
          state?: T;
          updated_at?: string;
        } | null;
        if (!row?.state || row.game !== game) return;
        onSnapshot({
          code: normalized,
          game,
          state: row.state,
          updatedAt: row.updated_at ?? new Date().toISOString(),
        });
      }
    )
    .subscribe((status) => {
      if (
        status === "SUBSCRIBED" ||
        status === "TIMED_OUT" ||
        status === "CLOSED" ||
        status === "CHANNEL_ERROR"
      ) {
        onStatus?.(status);
      }
    });

  return () => {
    void supabase?.removeChannel(channel);
  };
}
