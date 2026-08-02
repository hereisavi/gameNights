import { supabase } from "@/lib/supabase";
import type { FoilState } from "../engine/types";

const GAME = "foil" as const;

const MISSING_BACKEND =
  "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.";

export async function fetchFoilRoom(
  code: string
): Promise<FoilState | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("rooms")
    .select("state")
    .eq("code", code.trim().toUpperCase())
    .eq("game", GAME)
    .maybeSingle();

  if (error) {
    console.error("[foil] fetch room", error.message);
    return null;
  }
  if (!data?.state) return null;
  return data.state as FoilState;
}

export async function upsertFoilRoom(
  state: FoilState
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: MISSING_BACKEND };

  const { error } = await supabase.from("rooms").upsert(
    {
      code: state.code.trim().toUpperCase(),
      game: GAME,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "code" }
  );

  if (error) {
    console.error("[foil] upsert room", error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/** Subscribe to room row changes. Returns an unsubscribe fn. */
export function subscribeFoilRoom(
  code: string,
  onState: (state: FoilState) => void
): () => void {
  if (!supabase) return () => {};

  const normalized = code.trim().toUpperCase();
  const channel = supabase
    .channel(`foil:${normalized}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "rooms",
        filter: `code=eq.${normalized}`,
      },
      (payload) => {
        const row = payload.new as { state?: FoilState } | null;
        if (row?.state) onState(row.state);
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
