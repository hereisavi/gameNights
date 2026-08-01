import { useNavigate, useSearchParams } from "react-router";
import { Board } from "./components/Board";
import { ClueBar } from "./components/ClueBar";
import { GameChrome } from "./components/GameChrome";
import { generateRoomCode } from "./engine/generateBoard";
import type { Role, SessionMode, VariationId } from "./engine/types";
import { teamLabel, useCodenamesGame } from "./hooks/useCodenamesGame";

interface CodenamesRoomProps {
  code: string;
  role: Role;
  mode: SessionMode;
  round: number;
  variation: VariationId;
}

export function CodenamesRoom({
  code,
  role,
  mode,
  round,
  variation,
}: CodenamesRoomProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, scores, onGiveClue, onReveal, onEndTurn } = useCodenamesGame(
    code,
    mode,
    round,
    variation
  );

  const isDisplay = role === "display";
  const isLocal = mode === "local";
  const canGuess =
    isDisplay &&
    !state.winner &&
    (isLocal ? state.phase === "play" : state.phase === "guess");

  const startNewGame = () => {
    const nextRound = round + 1;
    const params = new URLSearchParams(searchParams);
    params.set("mode", mode);
    params.set("role", role);
    params.set("round", String(nextRound));
    params.set("variant", variation);
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <GameChrome
        state={state}
        scores={scores}
        isDisplay={isDisplay}
        onEndTurn={onEndTurn}
        onNewGame={startNewGame}
        onNewRoom={() => {
          const next = generateRoomCode();
          navigate(
            `/codenames/${next}?mode=${mode}&role=display&round=1&variant=${variation}`,
            { replace: true }
          );
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {isDisplay && isLocal && state.phase === "play" && (
          <p className="mb-6 text-[13px] text-muted-foreground">
            Clues are spoken at the table. Tap any word on this screen to reveal
            its colour — no typing needed.
          </p>
        )}

        {isDisplay && !isLocal && state.phase === "clue" && !state.winner && (
          <div className="mb-6">
            <ClueBar teamLabel={teamLabel(state.turn)} onSubmit={onGiveClue} />
            <p className="mt-2 text-[12px] text-muted-foreground">
              Enter the clue so guess limits stay in sync across devices.
            </p>
          </div>
        )}

        {!isDisplay && (
          <div className="mb-6 rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            Full key for room{" "}
            <strong className="text-foreground">{code}</strong>
            {round > 1 ? ` · game ${round}` : ""}. Operatives should only look
            at the room display.
            <button
              type="button"
              className="ml-2 text-primary underline-offset-2 hover:underline"
              onClick={() => {
                const params = new URLSearchParams();
                params.set("mode", mode);
                params.set("round", String(round));
                params.set("variant", variation);
                setSearchParams(params);
              }}
            >
              Change role
            </button>
          </div>
        )}

        <Board
          cards={state.cards}
          role={role}
          interactive={canGuess}
          onReveal={onReveal}
        />

        {state.phase === "ended" && isDisplay && (
          <div className="mt-10 flex flex-col items-center border border-border bg-card px-6 py-10 text-center">
            <p className="font-display text-3xl text-foreground md:text-4xl">
              Ready for another?
            </p>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-muted-foreground">
              Same room code — fresh words. Spymasters should reopen or refresh
              their key link after you start.
            </p>
            <button
              type="button"
              onClick={startNewGame}
              className="mt-8 bg-primary px-8 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
            >
              New game
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
