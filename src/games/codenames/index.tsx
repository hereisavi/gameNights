import { FormEvent, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { CodenamesRoom } from "./CodenamesRoom";
import { RolePicker } from "./components/RolePicker";
import {
  generateRoomCode,
  normalizeRoomCode,
} from "./engine/generateBoard";
import type { Role, SessionMode } from "./engine/types";

function parseRole(raw: string | null): Role | null {
  if (raw === "display" || raw === "spymaster") return raw;
  return null;
}

function parseMode(raw: string | null): SessionMode | null {
  if (raw === "local" || raw === "remote") return raw;
  return null;
}

function parseRound(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

export default function CodenamesPage() {
  const { code: codeParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [pendingMode, setPendingMode] = useState<SessionMode | null>(null);

  const code = codeParam ? normalizeRoomCode(codeParam) : null;
  const mode = parseMode(searchParams.get("mode"));
  const role = parseRole(searchParams.get("role"));
  const round = parseRound(searchParams.get("round"));

  // In-room with role + mode → play
  if (code && mode && role) {
    return (
      <CodenamesRoom code={code} role={role} mode={mode} round={round} />
    );
  }

  // In-room with mode, need role
  if (code && mode && !role) {
    return (
      <div className="min-h-screen bg-background">
        <div className="border-b border-border px-6 py-4">
          <Link to="/" className="font-display text-lg text-foreground">
            GAMEDEN
          </Link>
        </div>
        <RolePicker
          code={code}
          onChoose={(r) => {
            setSearchParams({
              mode,
              role: r,
              round: String(round),
            });
          }}
        />
      </div>
    );
  }

  // Code without mode (legacy link) — ask mode, keep code
  if (code && !mode) {
    return (
      <div className="min-h-screen bg-background text-foreground antialiased">
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
            <Link to="/" className="font-display text-xl text-foreground">
              GAMEDEN
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Room {code}
            </span>
          </div>
        </header>
        <SessionModeChooser
          onChoose={(m) => setSearchParams({ mode: m })}
        />
      </div>
    );
  }

  // Mode chosen on lobby — create or join
  if (!code && (mode || pendingMode)) {
    const activeMode = mode ?? pendingMode!;

    const createRoom = () => {
      const next = generateRoomCode();
      navigate(`/codenames/${next}?mode=${activeMode}&role=display&round=1`);
    };

    const joinRoom = (e: FormEvent) => {
      e.preventDefault();
      const normalized = normalizeRoomCode(joinCode);
      if (normalized.length < 3) return;
      navigate(`/codenames/${normalized}?mode=${activeMode}&round=1`);
    };

    return (
      <div className="min-h-screen bg-background text-foreground antialiased">
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
            <Link to="/" className="font-display text-xl text-foreground md:text-2xl">
              GAMEDEN
            </Link>
            <button
              type="button"
              onClick={() => {
                setPendingMode(null);
                navigate("/codenames");
              }}
              className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Change session type
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-lg px-6 py-16 md:py-24">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            {activeMode === "local" ? "Same floor" : "Apart"}
          </p>
          <h1 className="font-display text-4xl text-foreground md:text-5xl">
            {activeMode === "local" ? "Open the board." : "Open a remote table."}
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            {activeMode === "local"
              ? "Put this on the shared screen. Spymasters join with one link on their phones. Tap words to reveal — clues stay verbal."
              : "Structured clues and turns for when the table is split across places. Spymasters still use one shared key link."}
          </p>

          <button
            type="button"
            onClick={createRoom}
            className="mt-10 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
          >
            Create room
          </button>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              or join
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={joinRoom} className="flex flex-col gap-3 sm:flex-row">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Room code"
              className="flex-1 border border-border bg-card px-4 py-3 text-sm tracking-[0.2em] text-foreground outline-none focus:border-primary"
              maxLength={8}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="border border-border px-6 py-3 text-[13px] font-medium tracking-wide text-foreground transition-colors hover:border-primary"
            >
              Join
            </button>
          </form>
        </main>
      </div>
    );
  }

  // First screen — session mode
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-display text-xl text-foreground md:text-2xl">
            GAMEDEN
          </Link>
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Codenames
          </span>
        </div>
      </header>
      <SessionModeChooser onChoose={(m) => setPendingMode(m)} />
    </div>
  );
}

function SessionModeChooser({
  onChoose,
}: {
  onChoose: (mode: SessionMode) => void;
}) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 md:py-24">
      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
        Before you begin
      </p>
      <h1 className="font-display text-4xl leading-[1.1] text-foreground md:text-[3.25rem]">
        Where is everyone?
      </h1>
      <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted-foreground">
        The night plays differently when you share a room — or when you don’t.
        Choose how you’re gathering.
      </p>

      <div className="mt-12 flex flex-col gap-4">
        <button
          type="button"
          onClick={() => onChoose("local")}
          className="group border border-border bg-card px-6 py-7 text-left transition-colors hover:border-primary md:px-8"
        >
          <span className="block font-display text-2xl text-foreground transition-colors group-hover:text-primary md:text-3xl">
            Same floor
          </span>
          <span className="mt-2 block max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            You’re together around one screen. Spymasters peek at the key on
            their phones. Clues are spoken aloud — just tap words to reveal.
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChoose("remote")}
          className="group border border-border bg-card px-6 py-7 text-left transition-colors hover:border-primary md:px-8"
        >
          <span className="block font-display text-2xl text-foreground transition-colors group-hover:text-primary md:text-3xl">
            Different places
          </span>
          <span className="mt-2 block max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            The table is split across locations. Clues and turns stay structured
            so everyone stays in sync.
          </span>
        </button>
      </div>
    </main>
  );
}
