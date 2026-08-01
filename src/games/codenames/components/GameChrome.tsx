import { Link } from "react-router";
import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { teamLabel, variationLabel } from "../hooks/useCodenamesGame";
import type { GameState } from "../engine/types";

interface GameChromeProps {
  state: GameState;
  scores: { red: number; blue: number };
  isDisplay: boolean;
  onEndTurn: () => void;
  onNewGame: () => void;
  onNewRoom: () => void;
}

export function GameChrome({
  state,
  scores,
  isDisplay,
  onEndTurn,
  onNewGame,
  onNewRoom,
}: GameChromeProps) {
  const [copied, setCopied] = useState<"room" | "spy" | null>(null);

  const copy = async (kind: "room" | "spy", url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* ignore */
    }
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const base = `${origin}/codenames/${state.code}?mode=${state.mode}&round=${state.round}&variant=${state.variation}`;
  const roomUrl = `${base}&role=display`;
  const spyUrl = `${base}&role=spymaster`;

  const turnColor = state.turn === "red" ? "#8B3A3A" : "#1E4D7B";
  const isLocal = state.mode === "local";
  const gameOver = state.phase === "ended";

  let status = "";
  if (gameOver) {
    if (state.winner === "assassin-loss") {
      status = state.losingTeam
        ? `${teamLabel(state.losingTeam)} hit the assassin — ${teamLabel(
            state.losingTeam === "red" ? "blue" : "red"
          )} wins.`
        : "Assassin revealed — the round is over.";
    } else if (state.winner === "red" || state.winner === "blue") {
      status = `${teamLabel(state.winner)} wins.`;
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
              {isLocal ? "Same floor" : "Apart"}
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
          <div className="flex items-center gap-2">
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

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="font-display text-2xl md:text-3xl"
              style={{
                color: gameOver || isLocal ? "#1A1A18" : turnColor,
              }}
            >
              {status}
            </p>
            {!isDisplay && (
              <p className="mt-1 text-[12px] text-muted-foreground">
                Spymaster key — keep this screen private.
                {state.round > 1 ? ` Game ${state.round}.` : ""}
              </p>
            )}
          </div>
          <div className="flex items-center gap-6 text-sm">
            <div className="text-center">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Crimson
              </div>
              <div className="font-display text-2xl" style={{ color: "#8B3A3A" }}>
                {scores.red}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                Indigo
              </div>
              <div className="font-display text-2xl" style={{ color: "#1E4D7B" }}>
                {scores.blue}
              </div>
            </div>
          </div>
        </div>

        {isDisplay && (
          <div className="flex flex-wrap gap-2">
            {!isLocal && state.phase === "guess" && (
              <button
                type="button"
                onClick={onEndTurn}
                className="border border-border px-4 py-2 text-[12px] font-medium text-foreground transition-colors hover:border-primary"
              >
                End turn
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
            <button
              type="button"
              onClick={() => copy("spy", spyUrl)}
              className="border border-border px-4 py-2 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {copied === "spy" ? "Copied" : "Copy spymaster link"}
            </button>
          </div>
        )}

        {!isLocal && state.clueLog.length > 0 && isDisplay && (
          <div className="flex flex-wrap gap-2 border-t border-border pt-3">
            {state.clueLog.map((c, i) => (
              <span
                key={`${c.word}-${i}`}
                className="text-[12px] tracking-wide"
                style={{ color: c.team === "red" ? "#8B3A3A" : "#1E4D7B" }}
              >
                {c.word} {c.number}
                {i < state.clueLog.length - 1 ? " ·" : ""}
              </span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
