import { FormEvent, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { Check, Copy } from "lucide-react";
import { withBase } from "@/lib/basePath";
import { CATEGORIES } from "./data/categories";
import {
  foilsReadyCount,
  roundWinners,
  votesReadyCount,
  voteTally,
} from "./engine/rules";
import { MIN_PLAYERS, type FoilRole } from "./engine/types";
import {
  readStoredSeat,
  useFoilGame,
  writeStoredSeat,
} from "./hooks/useFoilGame";
import { tableModeLabel, type TableMode } from "@/games/session";
import type { CategoryId } from "./data/categories";

interface FoilRoomProps {
  code: string;
  /** Required when opening as host display; joiners inherit from synced state. */
  categoryId: CategoryId | null;
  rounds: number;
  mode: TableMode;
  role: FoilRole;
}

export function FoilRoom({
  code,
  categoryId,
  rounds,
  mode,
  role,
}: FoilRoomProps) {
  const isDisplay = role === "display";
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    state,
    ready,
    syncError,
    onAddPlayer,
    onStart,
    onSubmitFoil,
    onSubmitVote,
    onNextRound,
  } = useFoilGame(code, categoryId, rounds, mode, isDisplay);

  const [nameDraft, setNameDraft] = useState("");
  const [joinError, setJoinError] = useState("");
  const [foilDraft, setFoilDraft] = useState("");
  const [foilError, setFoilError] = useState("");
  const [copiedJoin, setCopiedJoin] = useState(false);
  const [myId, setMyId] = useState<string | null>(() => readStoredSeat(code));

  // Persist seat from URL pid once
  useEffect(() => {
    const fromUrl = searchParams.get("pid");
    if (fromUrl) {
      writeStoredSeat(code, fromUrl);
      setMyId(fromUrl);
    }
  }, [code, searchParams]);

  const me = useMemo(() => {
    if (!state || !myId) return null;
    return state.players.find((p) => p.id === myId) ?? null;
  }, [state, myId]);

  const catMeta = state
    ? CATEGORIES.find((c) => c.id === state.categoryId)
    : null;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const joinUrl = `${origin}${withBase(`/foil/${code}`)}?role=player`;

  const copyJoin = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopiedJoin(true);
      setTimeout(() => setCopiedJoin(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const joinAsPlayer = async (e: FormEvent) => {
    e.preventDefault();
    const player = await onAddPlayer(nameDraft);
    if (!player) {
      setJoinError("Name taken, room full, or game already started.");
      return;
    }
    setJoinError("");
    setNameDraft("");
    writeStoredSeat(code, player.id);
    setMyId(player.id);
    const next = new URLSearchParams(searchParams);
    next.set("role", "player");
    next.set("pid", player.id);
    setSearchParams(next, { replace: true });
  };

  const sendFoil = (e: FormEvent) => {
    e.preventDefault();
    if (!me || !state) return;
    const cleaned = foilDraft.trim();
    if (
      state.realAnswer &&
      cleaned.toLowerCase() === state.realAnswer.toLowerCase()
    ) {
      setFoilError("Too close to the real answer — invent something else.");
      return;
    }
    setFoilError("");
    onSubmitFoil(me.id, foilDraft);
    setFoilDraft("");
  };

  if (!ready) {
    return (
      <Shell code={code} mode={mode}>
        <p className="text-[15px] text-muted-foreground">Connecting to room…</p>
      </Shell>
    );
  }

  if (syncError && !state) {
    return (
      <Shell code={code} mode={mode}>
        <p className="text-[15px] text-primary">{syncError}</p>
        <p className="mt-3 text-[13px] text-muted-foreground">
          Confirm the <code className="text-foreground">rooms</code> table
          exists, Realtime is on, and RLS allows anon read/write.
        </p>
      </Shell>
    );
  }

  if (!state) {
    return (
      <Shell code={code} mode={mode}>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Joining
        </p>
        <h1 className="font-display text-3xl text-foreground">
          Waiting for the host screen
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Open this room on the shared board first — this phone will connect
          automatically.
        </p>
        {syncError && (
          <p className="mt-4 text-[13px] text-primary">{syncError}</p>
        )}
      </Shell>
    );
  }

  const lastRound = state.history[state.history.length - 1];
  const winners = roundWinners(state);
  const tally = voteTally(state);

  // ── Player: name yourself ──
  if (!isDisplay && !me && state.phase === "lobby") {
    return (
      <Shell code={state.code} mode={state.mode} category={catMeta?.title}>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Join the table
        </p>
        <h1 className="font-display text-3xl text-foreground md:text-4xl">
          What’s your name?
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          You’ll write foils and vote from this phone. The shared board shows
          the prompt and scores.
        </p>
        <form onSubmit={joinAsPlayer} className="mt-8">
          <input
            value={nameDraft}
            onChange={(e) => {
              setNameDraft(e.target.value);
              setJoinError("");
            }}
            placeholder="Your name"
            className="w-full border border-border bg-card px-4 py-3.5 text-sm outline-none focus:border-primary"
            maxLength={18}
            autoFocus
          />
          {joinError && (
            <p className="mt-2 text-[12px] text-primary">{joinError}</p>
          )}
          <button
            type="submit"
            className="mt-4 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground"
          >
            Take a seat
          </button>
        </form>
      </Shell>
    );
  }

  if (!isDisplay && !me) {
    return (
      <Shell code={state.code} mode={state.mode}>
        <p className="text-[15px] text-muted-foreground">
          The round already started without you, or this seat was lost. Ask the
          host to open a fresh room — or join during lobby.
        </p>
        <Link
          to="/foil"
          className="mt-8 inline-block text-primary underline-offset-2 hover:underline"
        >
          Back to Foil
        </Link>
      </Shell>
    );
  }

  if (!isDisplay && me && state.phase === "lobby") {
    return (
      <Shell code={state.code} mode={state.mode} category={catMeta?.title}>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          You’re in · {me.name}
        </p>
        <h1 className="font-display text-3xl text-foreground">
          Waiting for the deal
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Watch the shared board. The host starts when everyone has joined.
        </p>
        <ul className="mt-8 space-y-2">
          {state.players.map((p) => (
            <li
              key={p.id}
              className="border-b border-border py-2 font-display text-xl text-foreground"
            >
              {p.name}
              {p.id === me.id && (
                <span className="ml-2 text-[12px] text-primary">you</span>
              )}
            </li>
          ))}
        </ul>
      </Shell>
    );
  }

  return (
    <Shell code={state.code} mode={state.mode} category={catMeta?.title}>
      {/* ── Display lobby ── */}
      {isDisplay && state.phase === "lobby" && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            {tableModeLabel(state.mode)} · {catMeta?.title}
          </p>
          <h1 className="font-display text-4xl text-foreground md:text-5xl">
            Join on your phones
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Open Foil → Join with code{" "}
            <strong className="tracking-[0.15em] text-foreground">
              {state.code}
            </strong>
            . Enter your own name. This screen only watches the table.
          </p>

          <button
            type="button"
            onClick={copyJoin}
            className="mt-6 inline-flex items-center gap-2 border border-border px-4 py-2.5 text-[12px] text-muted-foreground hover:text-foreground"
          >
            {copiedJoin ? <Check size={14} /> : <Copy size={14} />}
            {copiedJoin ? "Join link copied" : "Copy join link"}
          </button>

          <h2 className="mt-10 font-display text-xl text-foreground">
            At the table
          </h2>
          {state.players.length === 0 ? (
            <p className="mt-3 text-[14px] text-muted-foreground">
              No one yet — waiting for phones…
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {state.players.map((p, i) => (
                <li
                  key={p.id}
                  className="border border-border bg-card px-4 py-3 font-display text-xl text-foreground"
                >
                  <span className="mr-3 text-[11px] text-muted-foreground">
                    {i + 1}
                  </span>
                  {p.name}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            disabled={state.players.length < MIN_PLAYERS}
            onClick={onStart}
            className="mt-10 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground disabled:opacity-40"
          >
            Deal the first prompt
          </button>
          {state.players.length < MIN_PLAYERS && (
            <p className="mt-3 text-center text-[12px] text-muted-foreground">
              Need at least {MIN_PLAYERS} players
            </p>
          )}
        </div>
      )}

      {/* ── Display: write ── */}
      {isDisplay && state.phase === "write" && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Round {state.roundsPlayed + 1} of {state.targetRounds} · Writing
          </p>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">
            {state.prompt}
          </h1>
          <p className="mt-4 text-[15px] text-muted-foreground">
            Foils stay on phones. Status updates here.
          </p>
          <ul className="mt-8 space-y-2">
            {state.players.map((p) => (
              <li
                key={p.id}
                className="flex justify-between border-b border-border py-2 text-sm"
              >
                <span>{p.name}</span>
                <span
                  className={
                    state.foils[p.id] ? "text-primary" : "text-muted-foreground"
                  }
                >
                  {state.foils[p.id] ? "Submitted" : "Still writing…"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[12px] text-muted-foreground">
            {foilsReadyCount(state)} / {state.players.length} submitted
          </p>
          <Leaderboard players={state.players} />
        </div>
      )}

      {/* ── Player: write ── */}
      {!isDisplay && me && state.phase === "write" && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            {me.name} · Your foil
          </p>
          <p className="font-display text-2xl text-foreground md:text-3xl">
            {state.prompt}
          </p>
          {state.foils[me.id] ? (
            <p className="mt-8 text-[15px] text-muted-foreground">
              Submitted. Watch the board — voting opens when everyone is ready.
            </p>
          ) : (
            <form onSubmit={sendFoil} className="mt-6">
              <input
                value={foilDraft}
                onChange={(e) => {
                  setFoilDraft(e.target.value);
                  setFoilError("");
                }}
                placeholder="A believable fake answer"
                className="w-full border border-border bg-card px-4 py-3.5 text-sm outline-none focus:border-primary"
                maxLength={120}
                autoFocus
                autoComplete="off"
              />
              {foilError && (
                <p className="mt-2 text-[12px] text-primary">{foilError}</p>
              )}
              <button
                type="submit"
                className="mt-4 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground"
              >
                Submit foil
              </button>
            </form>
          )}
        </div>
      )}

      {/* ── Display: anonymous answers + vote status ── */}
      {isDisplay && state.phase === "vote" && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Round {state.roundsPlayed + 1} of {state.targetRounds} · Vote
          </p>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">
            {state.prompt}
          </h1>
          <p className="mt-3 text-[15px] text-muted-foreground">
            Answers are anonymous. Vote on your phones.
          </p>
          <ol className="mt-8 space-y-3">
            {state.options.map((opt, i) => (
              <li
                key={opt.id}
                className="border border-border bg-card px-4 py-4 font-display text-xl text-foreground"
              >
                <span className="mr-3 text-[11px] text-muted-foreground">
                  {i + 1}
                </span>
                {opt.text}
              </li>
            ))}
          </ol>
          <ul className="mt-8 space-y-2">
            {state.players.map((p) => (
              <li
                key={p.id}
                className="flex justify-between border-b border-border py-2 text-sm"
              >
                <span>{p.name}</span>
                <span
                  className={
                    state.votes[p.id] ? "text-primary" : "text-muted-foreground"
                  }
                >
                  {state.votes[p.id] ? "Voted" : "Still voting…"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] text-muted-foreground">
            {votesReadyCount(state)} / {state.players.length} voted
          </p>
          <Leaderboard players={state.players} />
        </div>
      )}

      {/* ── Player: vote ── */}
      {!isDisplay && me && state.phase === "vote" && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            {me.name} · Vote
          </p>
          <p className="font-display text-2xl text-foreground">{state.prompt}</p>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Which answer is authentic?
          </p>
          {state.votes[me.id] ? (
            <p className="mt-8 text-[15px] text-muted-foreground">
              Vote locked. Watch the shared board for results.
            </p>
          ) : (
            <div className="mt-6 flex flex-col gap-2">
              {state.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSubmitVote(me.id, opt.id)}
                  className="border border-border bg-card px-4 py-4 text-left text-[15px] hover:border-primary"
                >
                  {opt.text}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Reveal ── */}
      {state.phase === "reveal" && lastRound && (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Reveal
          </p>
          <h1 className="font-display text-3xl text-foreground md:text-4xl">
            The real answer
          </h1>
          <p className="mt-4 border border-border bg-card px-5 py-4 font-display text-2xl text-primary">
            {state.realAnswer}
          </p>
          <p className="mt-2 text-[13px] text-muted-foreground">{state.prompt}</p>

          {isDisplay && (
            <>
              <h2 className="mt-10 font-display text-xl text-foreground">
                How the votes fell
              </h2>
              <ul className="mt-4 space-y-2">
                {state.options.map((opt) => {
                  const author = opt.authorId
                    ? state.players.find((p) => p.id === opt.authorId)?.name
                    : "Truth";
                  const n = tally[opt.id] ?? 0;
                  return (
                    <li
                      key={opt.id}
                      className="flex justify-between gap-4 border-b border-border py-2 text-sm"
                    >
                      <span>
                        <span className="text-foreground">{opt.text}</span>
                        <span className="ml-2 text-muted-foreground">
                          · {author}
                        </span>
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {n} vote{n === 1 ? "" : "s"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {winners.length > 0 && (
            <p className="mt-8 font-display text-2xl text-foreground">
              Round{" "}
              {winners.length === 1 ? "goes to" : "tied between"}{" "}
              <span className="text-primary">
                {winners.map((w) => w.name).join(" & ")}
              </span>
            </p>
          )}

          <h2 className="mt-10 font-display text-xl text-foreground">
            This round
          </h2>
          <ul className="mt-4 space-y-2">
            {state.players
              .slice()
              .sort(
                (a, b) =>
                  (lastRound.roundScores[b.id] ?? 0) -
                  (lastRound.roundScores[a.id] ?? 0)
              )
              .map((p) => (
                <li
                  key={p.id}
                  className="flex justify-between border-b border-border py-2 text-sm"
                >
                  <span>{p.name}</span>
                  <span className="text-muted-foreground">
                    +{lastRound.roundScores[p.id] ?? 0} · total {p.score}
                  </span>
                </li>
              ))}
          </ul>

          {isDisplay && (
            <>
              <Leaderboard players={state.players} />
              <button
                type="button"
                onClick={onNextRound}
                className="mt-10 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground"
              >
                {state.roundsPlayed >= state.targetRounds
                  ? "See final scores"
                  : "Next prompt"}
              </button>
            </>
          )}
          {!isDisplay && (
            <p className="mt-8 text-[13px] text-muted-foreground">
              Waiting for the next prompt on the board…
            </p>
          )}
        </div>
      )}

      {/* ── Ended ── */}
      {state.phase === "ended" && (
        <div className={isDisplay ? "text-center" : ""}>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Evening closed
          </p>
          <h1 className="font-display text-4xl text-foreground md:text-5xl">
            Final standings
          </h1>
          <ol className="mx-auto mt-10 max-w-sm space-y-3 text-left">
            {state.players
              .slice()
              .sort((a, b) => b.score - a.score)
              .map((p, i) => (
                <li
                  key={p.id}
                  className="flex items-baseline justify-between border-b border-border pb-2"
                >
                  <span className="font-display text-2xl">
                    <span className="mr-3 text-sm text-muted-foreground">
                      {i + 1}
                    </span>
                    {p.name}
                  </span>
                  <span className="text-primary">{p.score}</span>
                </li>
              ))}
          </ol>
          {isDisplay && (
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link
                to="/foil"
                className="bg-primary px-8 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground"
              >
                New table
              </Link>
              <Link
                to="/"
                className="border border-border px-8 py-3.5 text-[13px] font-medium"
              >
                Home
              </Link>
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}

function Leaderboard({
  players,
}: {
  players: { id: string; name: string; score: number }[];
}) {
  const ranked = [...players].sort((a, b) => b.score - a.score);
  return (
    <div className="mt-10 border-t border-border pt-6">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        Leaderboard
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
        {ranked.map((p, i) => (
          <li key={p.id} className="text-muted-foreground">
            <span className="text-foreground">
              {i + 1}. {p.name}
            </span>{" "}
            {p.score}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Shell({
  children,
  code,
  mode,
  category,
}: {
  children: ReactNode;
  code: string;
  mode: TableMode;
  category?: string;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 px-6 py-5">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/"
              className="font-display text-lg text-foreground hover:opacity-70"
            >
              GAMEDEN
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Foil
            </span>
            <span className="border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              {tableModeLabel(mode)}
            </span>
            {category && (
              <span className="border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                {category}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/how-to-play#foil"
              className="text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              How to play?
            </Link>
            <span className="border border-border bg-card px-3 py-1.5 text-sm font-semibold tracking-[0.2em]">
              {code}
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-6 py-10 md:py-14">{children}</main>
    </div>
  );
}
