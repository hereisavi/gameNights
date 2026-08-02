import { FormEvent, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { CodenamesRoom } from "./CodenamesRoom";
import { RolePicker } from "./components/RolePicker";
import {
  generateRoomCode,
  normalizeRoomCode,
} from "./engine/generateBoard";
import type { Role, SessionMode, VariationId } from "./engine/types";

const VARIATIONS: Array<{
  id: VariationId;
  title: string;
  blurb: string;
  available: boolean;
}> = [
  {
    id: "classic",
    title: "Classic",
    blurb: "Standard two-team Codenames. Spymasters, operatives, and the assassin.",
    available: true,
  },
  {
    id: "duet",
    title: "Duet",
    blurb:
      "Official two-player coop. Each of you holds a private key — clue the agents only you can see.",
    available: true,
  },
  {
    id: "sounding",
    title: "Sounding",
    blurb:
      "Fog of war. Each turn you glimpse a few agents, clue from that reading, and grow a shared constellation.",
    available: true,
  },
  {
    id: "story",
    title: "Story",
    blurb:
      "The Mirror & the River — an eight-chapter mystery on official Duet keys.",
    available: true,
  },
  {
    id: "pictures",
    title: "Pictures",
    blurb: "Image cards instead of words. Coming soon.",
    available: false,
  },
];

function parseRole(raw: string | null): Role | null {
  if (
    raw === "display" ||
    raw === "spymaster" ||
    raw === "player-a" ||
    raw === "player-b"
  ) {
    return raw;
  }
  return null;
}

function parseMode(raw: string | null): SessionMode | null {
  if (raw === "local" || raw === "remote") return raw;
  return null;
}

function parseVariation(raw: string | null): VariationId {
  if (
    raw === "duet" ||
    raw === "sounding" ||
    raw === "pictures" ||
    raw === "classic" ||
    raw === "story"
  ) {
    return raw;
  }
  return "classic";
}

function parseChapter(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

function parseRound(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

function OptionCard({
  selected,
  disabled,
  title,
  blurb,
  badge,
  onClick,
}: {
  selected: boolean;
  disabled?: boolean;
  title: string;
  blurb: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="relative border px-4 py-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45"
      style={{
        borderColor: selected ? "#1E4D7B" : "#D9D6CF",
        background: selected ? "rgba(30, 77, 123, 0.06)" : "#FAFAF8",
      }}
    >
      {badge && (
        <span className="absolute right-3 top-3 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {badge}
        </span>
      )}
      <span className="block font-display text-xl text-foreground">{title}</span>
      <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">
        {blurb}
      </span>
    </button>
  );
}

function LobbyShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="font-display text-xl text-foreground md:text-2xl">
            GAMEDEN
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/how-to-play#codenames"
              className="text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              How to play?
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Codenames
            </span>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

export default function CodenamesPage() {
  const { code: codeParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");
  const [variation, setVariation] = useState<VariationId>("classic");
  const [mode, setMode] = useState<SessionMode>("local");

  const code = codeParam ? normalizeRoomCode(codeParam) : null;
  const urlMode = parseMode(searchParams.get("mode"));
  const role = parseRole(searchParams.get("role"));
  const round = parseRound(searchParams.get("round"));
  const urlVariation = parseVariation(searchParams.get("variant"));
  const urlChapter = parseChapter(searchParams.get("chapter"));

  // In-room with role + mode → play
  if (code && urlMode && role) {
    return (
      <CodenamesRoom
        code={code}
        role={role}
        mode={urlMode}
        round={round}
        variation={urlVariation}
        storyChapter={urlVariation === "story" ? urlChapter : 0}
      />
    );
  }

  // Joining an existing room — pick role only
  if (code && urlMode && !role) {
    return (
      <LobbyShell>
        <RolePicker
          code={code}
          variation={urlVariation}
          onChoose={(r) => {
            const next: Record<string, string> = {
              mode: urlMode,
              role: r,
              round: String(round),
              variant: urlVariation,
            };
            if (urlVariation === "story") next.chapter = String(urlChapter);
            setSearchParams(next);
          }}
        />
      </LobbyShell>
    );
  }

  // Legacy room link without mode — still need mode, but keep it compact on one form
  if (code && !urlMode) {
    return (
      <LobbyShell>
        <main className="mx-auto max-w-xl px-6 py-14 md:py-20">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Room {code}
          </p>
          <h1 className="font-display text-4xl text-foreground">Join this room</h1>
          <p className="mt-3 text-[15px] text-muted-foreground">
            How is this table playing?
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <OptionCard
              selected={mode === "local"}
              title="Same floor"
              blurb="Shared screen in one room."
              onClick={() => setMode("local")}
            />
            <OptionCard
              selected={mode === "remote"}
              title="Different places"
              blurb="Structured clues across locations."
              onClick={() => setMode("remote")}
            />
          </div>
          <button
            type="button"
            onClick={() =>
              setSearchParams({
                mode,
                round: String(round || 1),
                variant: variation,
              })
            }
            className="mt-8 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
          >
            Continue
          </button>
        </main>
      </LobbyShell>
    );
  }

  // Single lobby: variation + session + create / join
  const createRoom = () => {
    if (!VARIATIONS.find((v) => v.id === variation)?.available) return;
    const next = generateRoomCode();
    const chapter = variation === "story" ? "&chapter=1" : "";
    navigate(
      `/codenames/${next}?mode=${mode}&role=display&round=1&variant=${variation}${chapter}`
    );
  };

  const joinRoom = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRoomCode(joinCode);
    if (normalized.length < 3) return;
    const chapter = variation === "story" ? "&chapter=1" : "";
    navigate(
      `/codenames/${normalized}?mode=${mode}&round=1&variant=${variation}${chapter}`
    );
  };

  return (
    <LobbyShell>
      <main className="mx-auto max-w-xl px-6 py-12 md:py-16">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Set the table
        </p>
        <h1 className="font-display text-4xl leading-[1.1] text-foreground md:text-5xl">
          Open Codenames
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          Choose a variation and how you’re gathering, then create a room — or
          join one already in play.
        </p>

        {/* Variation */}
        <section className="mt-12">
          <div className="mb-4">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Step 1
            </p>
            <h2 className="font-display text-2xl text-foreground md:text-[1.75rem]">
              Variation
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Pick how you want to play.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            {VARIATIONS.map((v) => (
              <OptionCard
                key={v.id}
                selected={variation === v.id}
                disabled={!v.available}
                title={v.title}
                blurb={v.blurb}
                badge={v.available ? undefined : "Soon"}
                onClick={() => {
                  if (v.available) setVariation(v.id);
                }}
              />
            ))}
          </div>
        </section>

        {/* Session */}
        <section className="mt-12">
          <div className="mb-4">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Step 2
            </p>
            <h2 className="font-display text-2xl text-foreground md:text-[1.75rem]">
              Where is everyone?
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Choose how the table is gathering tonight.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <OptionCard
              selected={mode === "local"}
              title="Same floor"
              blurb="One shared screen. Clues stay verbal — tap to reveal."
              onClick={() => setMode("local")}
            />
            <OptionCard
              selected={mode === "remote"}
              title="Different places"
              blurb="Typed clues and turns across locations."
              onClick={() => setMode("remote")}
            />
          </div>
        </section>

        {/* Actions */}
        <section className="mt-12">
          <div className="mb-4">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Step 3
            </p>
            <h2 className="font-display text-2xl text-foreground md:text-[1.75rem]">
              Open the room
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Create a new table, or join with a code.
            </p>
          </div>
          <button
            type="button"
            onClick={createRoom}
            className="w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
          >
            Create room
          </button>

          <div className="my-7 flex items-center gap-4">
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
        </section>
      </main>
    </LobbyShell>
  );
}
