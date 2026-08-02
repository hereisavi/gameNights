import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Board } from "./components/Board";
import { ClueBar } from "./components/ClueBar";
import { ClueConstellation } from "./components/ClueConstellation";
import { GameChrome } from "./components/GameChrome";
import { STORY_PACK_V1 } from "./data/story-pack-v1";
import { generateRoomCode } from "./engine/generateBoard";
import type { Role, SessionMode, VariationId } from "./engine/types";
import {
  isCoopVariation,
  isDualKeyVariation,
  isSoundingVariation,
  seatFromRole,
} from "./engine/types";
import {
  howToPlayHash,
  seatLabel,
  teamLabel,
  useCodenamesGame,
} from "./hooks/useCodenamesGame";

interface CodenamesRoomProps {
  code: string;
  role: Role;
  mode: SessionMode;
  round: number;
  variation: VariationId;
  storyChapter?: number;
}

export function CodenamesRoom({
  code,
  role,
  mode,
  round,
  variation,
  storyChapter = 0,
}: CodenamesRoomProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    state,
    ready,
    syncError,
    scores,
    onGiveClue,
    onReveal,
    onEndTurn,
    onToggleMemory,
  } = useCodenamesGame(
    code,
    mode,
    round,
    variation,
    storyChapter,
    role === "display"
  );

  const isDisplay = role === "display";
  const isLocal = mode === "local";
  const isCoop = isCoopVariation(variation);
  const isDual = isDualKeyVariation(variation);
  const isSounding = isSoundingVariation(variation);
  const mySeat = seatFromRole(role);
  const [peekSurvey, setPeekSurvey] = useState(false);

  useEffect(() => {
    if (!state) return;
    if (state.phase === "guess" || state.phase === "ended") {
      setPeekSurvey(false);
    }
  }, [state]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-background px-6 py-16 text-foreground antialiased">
        <p className="text-[15px] text-muted-foreground">Connecting to room…</p>
      </div>
    );
  }

  if (syncError && !state) {
    return (
      <div className="min-h-screen bg-background px-6 py-16 text-foreground antialiased">
        <p className="text-[15px] text-primary">{syncError}</p>
        <p className="mt-3 max-w-md text-[13px] text-muted-foreground">
          Confirm the shared <code className="text-foreground">rooms</code> table
          (primary key <code className="text-foreground">code, game</code>),
          Realtime, and anon RLS. See{" "}
          <code className="text-foreground">supabase/rooms.sql</code>.
        </p>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen bg-background px-6 py-16 text-foreground antialiased">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Joining
        </p>
        <h1 className="font-display text-3xl text-foreground">
          Waiting for the host screen
        </h1>
        <p className="mt-3 max-w-md text-[15px] text-muted-foreground">
          Open this room on the shared board first — this phone will connect
          automatically.
        </p>
        {syncError && (
          <p className="mt-4 text-[13px] text-primary">{syncError}</p>
        )}
      </div>
    );
  }

  const isActiveSurveyor =
    isSounding && mySeat !== null && mySeat === state.clueSeat;

  const canGuess =
    isDisplay &&
    !state.winner &&
    (isCoop
      ? isLocal
        ? state.phase === "play" || state.phase === "guess"
        : state.phase === "guess"
      : isLocal
        ? state.phase === "play"
        : state.phase === "guess");

  // Typed clues only when apart — same floor is spoken
  const showClueBar =
    isDisplay &&
    !state.winner &&
    !isLocal &&
    (isCoop ? state.phase === "clue" : state.phase === "clue");

  const wordById = (() => {
    const m = new Map<number, string>();
    for (const c of state.cards) m.set(c.id, c.word);
    return m;
  })();

  const constellationMap = (() => {
    const m = new Map<number, number>();
    state.clueLog.forEach((entry, i) => {
      for (const id of entry.contactedIds) m.set(id, i);
    });
    return m;
  })();

  const surveyIdsForView =
    isSounding && state.phase !== "ended"
      ? isActiveSurveyor || (isDisplay && peekSurvey)
        ? state.surveyIds
        : []
      : [];

  const startNewGame = () => {
    const nextRound = Math.max(round, state.round) + 1;
    const params = new URLSearchParams(searchParams);
    params.set("mode", mode);
    params.set("role", role);
    params.set("round", String(nextRound));
    params.set("variant", variation);
    if (variation === "story" && state.storyChapter) {
      params.set("chapter", String(state.storyChapter));
    }
    setSearchParams(params, { replace: true });
  };

  const goNextChapter = () => {
    const next =
      state.storyChapter < STORY_PACK_V1.chapters.length
        ? state.storyChapter + 1
        : 1;
    const params = new URLSearchParams(searchParams);
    params.set("mode", mode);
    params.set("role", role);
    params.set("round", "1");
    params.set("variant", "story");
    params.set("chapter", String(next));
    setSearchParams(params, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      {syncError && (
        <p className="border-b border-border bg-card px-4 py-2 text-center text-[12px] text-primary">
          {syncError}
        </p>
      )}
      <GameChrome
        state={state}
        scores={scores}
        isDisplay={isDisplay}
        onEndTurn={onEndTurn}
        onNewGame={startNewGame}
        onToggleMemory={onToggleMemory}
        onNewRoom={() => {
          const next = generateRoomCode();
          const chapter =
            variation === "story"
              ? `&chapter=${state.storyChapter || 1}`
              : "";
          navigate(
            `/codenames/${next}?mode=${mode}&role=display&round=1&variant=${variation}${chapter}`,
            { replace: true }
          );
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {isDisplay && isLocal && !isCoop && state.phase === "play" && (
          <p className="mb-6 text-[13px] text-muted-foreground">
            Clues are spoken at the table. Tap any word on this host screen to
            reveal its colour — phones hold private keys only.
          </p>
        )}

        {isDisplay &&
          isLocal &&
          isDual &&
          (state.phase === "play" || state.phase === "guess") && (
            <p className="mb-6 text-[13px] text-muted-foreground">
              {seatLabel(state.clueSeat)} looks at their key and says a clue
              aloud. Partner taps words here — first tap starts the turn (one
              timer). Keep going while correct; a bystander ends the turn.
            </p>
          )}

        {isDisplay &&
          !isLocal &&
          isDual &&
          state.phase === "clue" && (
            <p className="mb-6 text-[13px] text-muted-foreground">
              {seatLabel(state.clueSeat)} looks at their private key and types a
              clue for agents only they can see. Partner guesses on this board —
              keep going while correct; a bystander ends the turn.
            </p>
          )}

        {isDisplay &&
          isLocal &&
          isSounding &&
          (state.phase === "play" || state.phase === "clue") && (
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <p className="text-[13px] text-muted-foreground">
                {seatLabel(state.clueSeat)} reads the sounding, says a clue
                aloud, then partner taps — first tap starts the turn.
              </p>
              <button
                type="button"
                onClick={() => setPeekSurvey((v) => !v)}
                className="border border-border px-3 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:border-primary"
              >
                {peekSurvey ? "Hide sounding" : "Show sounding"}
              </button>
              {peekSurvey && (
                <span className="text-[12px] text-muted-foreground">
                  Partner looks away — green tiles are this turn’s reading.
                </span>
              )}
            </div>
          )}

        {isDisplay &&
          !isLocal &&
          isSounding &&
          state.phase === "clue" && (
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <p className="text-[13px] text-muted-foreground">
                {seatLabel(state.clueSeat)} reads their sounding, then types a
                clue. Partner taps at most that many words.
              </p>
            </div>
          )}

        {isDisplay &&
          isCoop &&
          state.phase === "guess" &&
          state.clue &&
          !(isLocal && state.clue.word === "·") && (
          <p className="mb-6 font-display text-xl text-foreground">
            Guessing{" "}
            <span className="text-primary">
              {state.clue.word} {state.clue.number}
            </span>
            {isSounding && (
              <span className="ml-3 font-sans text-sm text-muted-foreground">
                {state.guessesRemaining} guess
                {state.guessesRemaining === 1 ? "" : "es"} left
              </span>
            )}
            {isDual && (
              <span className="ml-3 font-sans text-sm text-muted-foreground">
                Keep going while correct
              </span>
            )}
          </p>
        )}

        {isDisplay &&
          isLocal &&
          isCoop &&
          state.phase === "guess" && (
          <p className="mb-6 font-display text-xl text-foreground">
            Guessing · {seatLabel(state.clueSeat)}’s clue
            {isSounding && (
              <span className="ml-3 font-sans text-sm text-muted-foreground">
                {state.guessesRemaining} left
              </span>
            )}
            {isDual && (
              <span className="ml-3 font-sans text-sm text-muted-foreground">
                Keep going while correct
              </span>
            )}
          </p>
        )}

        {showClueBar && (
          <div className="mb-6">
            <ClueBar
              teamLabel={
                isCoop ? seatLabel(state.clueSeat) : teamLabel(state.turn)
              }
              onSubmit={onGiveClue}
            />
            {isDual && (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Clue from {seatLabel(state.clueSeat)}’s key. Each clue spends one
                timer.{" "}
                <Link
                  to={`/how-to-play#${howToPlayHash(variation)}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  How to play?
                </Link>
              </p>
            )}
            {isSounding && (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Number = max taps this turn. Each clue spends one timer.{" "}
                <Link
                  to={`/how-to-play#${howToPlayHash(variation)}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  How to play?
                </Link>
              </p>
            )}
          </div>
        )}

        {!isDisplay && (
          <div className="mb-6 rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            {isDual && (
              <>
                Private key for{" "}
                <strong className="text-foreground">
                  {mySeat === "a" ? "Player A" : "Player B"}
                </strong>
                {" — "}
                green diamonds are agents your partner must contact. Black is
                assassin.
              </>
            )}
            {isSounding && (
              <>
                {isActiveSurveyor ? (
                  <>
                    Your survey is live — highlighted words are this turn’s
                    reading
                    {state.surveySize === 4 ? " (triangulation: 4)" : ""}. Give
                    the clue on the room display.
                  </>
                ) : (
                  <>
                    Waiting — {seatLabel(state.clueSeat)} holds the survey. Your
                    phone stays dark until it’s your turn.
                  </>
                )}
              </>
            )}
            {!isCoop && (
              <>
                Full key for room{" "}
                <strong className="text-foreground">{code}</strong>.
              </>
            )}
            <button
              type="button"
              className="ml-2 text-primary underline-offset-2 hover:underline"
              onClick={() => {
                const params = new URLSearchParams();
                params.set("mode", mode);
                params.set("round", String(round));
                params.set("variant", variation);
                if (variation === "story") {
                  params.set("chapter", String(state.storyChapter || 1));
                }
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
          fadedIds={state.fadedIds}
          surveyIds={surveyIdsForView}
          constellationMap={isCoop && isDisplay ? constellationMap : undefined}
          onReveal={onReveal}
        />

        {isCoop && isDisplay && (
          <div className="mt-8">
            <ClueConstellation log={state.clueLog} wordById={wordById} />
          </div>
        )}

        {state.phase === "ended" && isDisplay && (
          <div className="mt-10 flex flex-col items-center border border-border bg-card px-6 py-10 text-center">
            <p className="font-display text-3xl text-foreground md:text-4xl">
              {state.winner === "coop-win"
                ? "You read each other."
                : "Ready for another?"}
            </p>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-muted-foreground">
              {variation === "story" && state.winner === "coop-win"
                ? state.storyChapter < STORY_PACK_V1.chapters.length
                  ? "The next chapter awaits — same partnership, new board."
                  : "The Mirror & the River is complete. Begin again, or start a fresh room."
                : "Same room code — fresh words. Refresh private key links after a new game."}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {variation === "story" &&
                state.winner === "coop-win" &&
                state.storyChapter < STORY_PACK_V1.chapters.length && (
                  <button
                    type="button"
                    onClick={goNextChapter}
                    className="bg-primary px-8 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    Next chapter
                  </button>
                )}
              <button
                type="button"
                onClick={startNewGame}
                className={
                  variation === "story" && state.winner === "coop-win"
                    ? "border border-border px-8 py-3.5 text-[13px] font-medium tracking-wide text-foreground"
                    : "bg-primary px-8 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
                }
              >
                New game
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
