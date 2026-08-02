import { supabase } from "@/lib/supabase";
import type { FoilState } from "../engine/types";

const GAME = "foil" as const;

const MISSING_BACKEND =
  "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.";

export type FoilRoomSnapshot = {
  state: FoilState;
  /** ISO timestamp from the rooms row — used to ignore stale reads. */
  updatedAt: string;
};

export async function fetchFoilRoom(
  code: string
): Promise<FoilRoomSnapshot | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("rooms")
    .select("state, updated_at")
    .eq("code", code.trim().toUpperCase())
    .eq("game", GAME)
    .maybeSingle();

  if (error) {
    console.error("[foil] fetch room", error.message);
    return null;
  }
  if (!data?.state) return null;
  return {
    state: data.state as FoilState,
    updatedAt: (data.updated_at as string) ?? new Date(0).toISOString(),
  };
}

export async function upsertFoilRoom(
  state: FoilState
): Promise<{ ok: boolean; error?: string; updatedAt?: string }> {
  if (!supabase) return { ok: false, error: MISSING_BACKEND };

  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from("rooms").upsert(
    {
      code: state.code.trim().toUpperCase(),
      game: GAME,
      state,
      updated_at: updatedAt,
    },
    { onConflict: "code" }
  );

  if (error) {
    console.error("[foil] upsert room", error);
    return { ok: false, error: error.message };
  }
  return { ok: true, updatedAt };
}

export type RealtimeStatus =
  | "SUBSCRIBED"
  | "TIMED_OUT"
  | "CLOSED"
  | "CHANNEL_ERROR";

/** Subscribe to room row changes. Returns an unsubscribe fn. */
export function subscribeFoilRoom(
  code: string,
  onSnapshot: (snap: FoilRoomSnapshot) => void,
  onStatus?: (status: RealtimeStatus) => void
): () => void {
  if (!supabase) return () => {};

  const normalized = code.trim().toUpperCase();
  // Unique channel per subscriber — shared names can clobber on one client.
  const channel = supabase
    .channel(`foil:${normalized}:${crypto.randomUUID()}`)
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
          state?: FoilState;
          updated_at?: string;
        } | null;
        if (!row?.state) return;
        onSnapshot({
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

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
