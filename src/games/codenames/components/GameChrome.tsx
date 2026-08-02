import { Link } from "react-router";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { withBase } from "@/lib/basePath";
import {
  howToPlayHash,
  seatLabel,
  teamLabel,
  variationLabel,
} from "../hooks/useCodenamesGame";
import type { GameState } from "../engine/types";
import {
  isCoopVariation,
  isDualKeyVariation,
  isSoundingVariation,
} from "../engine/types";
import { STORY_PACK_V1 } from "../data/story-pack-v1";

interface GameChromeProps {
  state: GameState;
  scores: { red: number; blue: number; agents: number };
  isDisplay: boolean;
  onEndTurn: () => void;
  onNewGame: () => void;
  onNewRoom: () => void;
  onToggleMemory: () => void;
}

export function GameChrome({
  state,
  scores,
  isDisplay,
  onEndTurn,
  onNewGame,
  onNewRoom,
  onToggleMemory,
}: GameChromeProps) {
  const [copied, setCopied] = useState<"room" | "a" | "b" | "spy" | null>(null);

  const copy = async (
    kind: "room" | "a" | "b" | "spy",
    url: string
  ) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* ignore */
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const chapterQ =
    state.variation === "story" ? `&chapter=${state.storyChapter}` : "";
  const base = `${origin}${withBase(`/codenames/${state.code}`)}?mode=${state.mode}&round=${state.round}&variant=${state.variation}${chapterQ}`;
  const roomUrl = `${base}&role=display`;
  const keyAUrl = `${base}&role=player-a`;
  const keyBUrl = `${base}&role=player-b`;
  const spyUrl = `${base}&role=spymaster`;

  const turnColor = state.turn === "red" ? "#8B3A3A" : "#1E4D7B";
  const isLocal = state.mode === "local";
  const isCoop = isCoopVariation(state.variation);
  const isDual = isDualKeyVariation(state.variation);
  const isSounding = isSoundingVariation(state.variation);
  const gameOver = state.phase === "ended";
  const howTo = `/how-to-play#${howToPlayHash(state.variation)}`;

  const chapterMeta =
    state.variation === "story" && state.storyChapter > 0
      ? STORY_PACK_V1.chapters.find((c) => c.n === state.storyChapter)
      : null;

  let status = "";
  if (gameOver) {
    if (state.winner === "coop-win") {
      status = "Mission complete — you found every agent.";
    } else if (state.winner === "coop-loss") {
      status = "Out of time. The mission is lost.";
    } else if (state.winner === "assassin-loss") {
      status = isCoop
        ? "Assassin. The mission collapses."
        : state.losingTeam
          ? `${teamLabel(state.losingTeam)} hit the assassin — ${teamLabel(
              state.losingTeam === "red" ? "blue" : "red"
            )} wins.`
          : "Assassin revealed — the round is over.";
    } else if (state.winner === "red" || state.winner === "blue") {
      status = `${teamLabel(state.winner)} wins.`;
    }
  } else if (isCoop) {
    const seat = seatLabel(state.clueSeat);
    if (state.phase === "guess") {
      if (isLocal) {
        status = isDual
          ? `${seat} — guessing (spoken clue) · keep going while correct · ${scores.agents} agents · ${state.timerTokens} timers`
          : `${seat} — guessing · ${state.guessesRemaining} left · ${scores.agents} agents · ${state.timerTokens} timers`;
      } else if (state.clue) {
        status = isDual
          ? `${seat} clue: ${state.clue.word} ${state.clue.number} · keep going while correct · ${scores.agents} agents · ${state.timerTokens} timers`
          : `${seat} clue: ${state.clue.word} ${state.clue.number} · ${state.guessesRemaining} left · ${scores.agents} agents · ${state.timerTokens} timers`;
      }
    } else if (isLocal) {
      status = `${seat} — say a clue, then tap · ${scores.agents} agents · ${state.timerTokens} timers`;
    } else {
      status = `${seat} gives the next clue · ${scores.agents} agents · ${state.timerTokens} timers`;
    }
  } else if (isLocal) {
    status = `${teamLabel(state.startingTeam)} starts. Tap a word to reveal.`;
  } else if (state.phase === "clue") {
    status = `${teamLabel(state.turn)} spymaster — give a clue.`;
  } else if (state.clue) {
    status = `${teamLabel(state.turn)} guessing: ${state.clue.word} ${state.clue.number} · ${state.guessesRemaining} left`;
  }

  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/"
              className="font-display text-lg text-foreground transition-opacity hover:opacity-70"
            >
              GAMEDEN
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Codenames
            </span>
            <span className="border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {isLocal ? "Shared board" : "Connected rooms"}
            </span>
            <span className="border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {variationLabel(state.variation)}
            </span>
            {state.round > 1 && (
              <span className="text-[11px] text-muted-foreground">
                Game {state.round}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={howTo}
              className="text-[12px] text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
            >
              How to play?
            </Link>
            <span className="border border-border bg-card px-3 py-1.5 font-sans text-sm font-semibold tracking-[0.2em] text-foreground">
              {state.code}
            </span>
            {isDisplay && (
              <button
                type="button"
                onClick={() => copy("room", roomUrl)}
                className="inline-flex items-center gap-1.5 border border-border px-3 py-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
              >
                {copied === "room" ? <Check size={13} /> : <Copy size={13} />}
                Copy board link
              </button>
            )}
          </div>
        </div>

        {chapterMeta && (
          <div className="border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
              Chapter {chapterMeta.n} — {STORY_PACK_V1.title}
            </p>
            <p className="mt-1 font-display text-xl text-foreground">
              {chapterMeta.title}
            </p>
            <p className="mt-1 text-[13px] italic text-muted-foreground">
              {chapterMeta.epigraph}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="font-display text-2xl md:text-3xl"
              style={{
                color:
                  gameOver || isLocal || isCoop ? "#1A1A18" : turnColor,
              }}
            >
              {status}
            </p>
            {!isDisplay && (
              <p className="mt-1 text-[12px] text-muted-foreground">
                {isSounding
                  ? "Private seat — keep this screen to yourself."
                  : isDual
                    ? "Private key — keep this screen to yourself."
                    : "Spymaster key — keep this screen private."}
              </p>
            )}
          </div>
          <div className="flex items-center gap-6 text-sm">
            {isCoop ? (
              <>
                <div className="text-center">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Agents
                  </div>
                  <div
                    className="font-display text-2xl"
                    style={{ color: "#3D6B4F" }}
                  >
                    {scores.agents}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Timers
                  </div>
                  <div className="font-display text-2xl text-foreground">
                    {state.timerTokens}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-center">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Crimson
                  </div>
                  <div
                    className="font-display text-2xl"
                    style={{ color: "#8B3A3A" }}
                  >
                    {scores.red}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Indigo
                  </div>
                  <div
                    className="font-display text-2xl"
                    style={{ color: "#1E4D7B" }}
                  >
                    {scores.blue}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {isDisplay && (
          <div className="flex flex-wrap gap-2">
            {isCoop && state.phase === "guess" && (
              <button
                type="button"
                onClick={onEndTurn}
                className="border border-border px-4 py-2 text-[12px] font-medium text-foreground transition-colors hover:border-primary"
              >
                End guesses
              </button>
            )}
            {!isCoop && !isLocal && state.phase === "guess" && (
              <button
                type="button"
                onClick={onEndTurn}
                className="border border-border px-4 py-2 text-[12px] font-medium text-foreground transition-colors hover:border-primary"
              >
                End turn
              </button>
            )}
            {isCoop && (
              <button
                type="button"
                onClick={onToggleMemory}
                className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Memory fade: {state.memoryFade ? "On" : "Off"}
              </button>
            )}
            {!gameOver && (
              <button
                type="button"
                onClick={() => {
                  if (confirm("Start a new game with a fresh set of words?")) {
                    onNewGame();
                  }
                }}
                className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                New game
              </button>
            )}
            <button
              type="button"
              onClick={onNewRoom}
              className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              New room
            </button>
            {isCoop ? (
              <>
                <button
                  type="button"
                  onClick={() => copy("a", keyAUrl)}
                  className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copied === "a" ? "Copied" : "Copy Player A link"}
                </button>
                <button
                  type="button"
                  onClick={() => copy("b", keyBUrl)}
                  className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copied === "b" ? "Copied" : "Copy Player B link"}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => copy("spy", spyUrl)}
                className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {copied === "spy" ? "Copied" : "Copy spymaster link"}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
