import { FormEvent, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { FoilRoom } from "./FoilRoom";
import { CATEGORIES, type CategoryId } from "./data/categories";
import { generateRoomCode, normalizeRoomCode } from "./engine/rules";
import { DEFAULT_ROUNDS, type FoilRole } from "./engine/types";
import {
  parseTableMode,
  TABLE_MODE_OPTIONS,
  type TableMode,
} from "@/games/session";

function parseCategory(raw: string | null): CategoryId | null {
  if (
    raw === "plots" ||
    raw === "facts" ||
    raw === "caption" ||
    raw === "truth" ||
    raw === "rejects"
  ) {
    return raw;
  }
  return null;
}

function parseRounds(raw: string | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return DEFAULT_ROUNDS;
  return Math.min(10, Math.floor(n));
}

function parseRole(raw: string | null): FoilRole | null {
  if (raw === "player") return "player";
  if (raw === "display") return "display";
  return null;
}

function LobbyShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-xl items-center justify-between px-6 py-5">
          <Link
            to="/"
            className="font-display text-xl text-foreground md:text-2xl"
          >
            GAMEDEN
          </Link>
          <div className="flex items-center gap-4">
            <Link
              to="/how-to-play#foil"
              className="text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              How to play?
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Foil
            </span>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

function OptionCard({
  selected,
  title,
  blurb,
  onClick,
}: {
  selected: boolean;
  title: string;
  blurb: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border px-4 py-4 text-left transition-colors"
      style={{
        borderColor: selected ? "#1E4D7B" : "#D9D6CF",
        background: selected ? "rgba(30, 77, 123, 0.06)" : "#FAFAF8",
      }}
    >
      <span className="block font-display text-xl text-foreground">{title}</span>
      <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">
        {blurb}
      </span>
    </button>
  );
}

export default function FoilPage() {
  const { code: codeParam } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState<CategoryId>("plots");
  const [rounds, setRounds] = useState(DEFAULT_ROUNDS);
  const [mode, setMode] = useState<TableMode>("hosted");
  const [joinCode, setJoinCode] = useState("");

  const code = codeParam ? normalizeRoomCode(codeParam) : null;
  const urlCategory = parseCategory(searchParams.get("cat"));
  const urlRounds = parseRounds(searchParams.get("rounds"));
  const urlMode = parseTableMode(searchParams.get("mode")) ?? "hosted";
  const role = parseRole(searchParams.get("role"));

  // In a room: host has role=display (+ cat); joiners have role=player (cat from sync)
  if (code && role === "display" && urlCategory) {
    return (
      <FoilRoom
        code={code}
        categoryId={urlCategory}
        rounds={urlRounds}
        mode={urlMode}
        role="display"
      />
    );
  }

  if (code && (role === "player" || (!role && !urlCategory))) {
    return (
      <FoilRoom
        code={code}
        categoryId={null}
        rounds={urlRounds}
        mode={urlMode}
        role="player"
      />
    );
  }

  // Code without role but with cat — treat as host continuing
  if (code && urlCategory) {
    return (
      <FoilRoom
        code={code}
        categoryId={urlCategory}
        rounds={urlRounds}
        mode={urlMode}
        role="display"
      />
    );
  }

  const create = () => {
    const next = generateRoomCode();
    navigate(
      `/foil/${next}?cat=${category}&rounds=${rounds}&mode=${mode}&role=display`
    );
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRoomCode(joinCode);
    if (normalized.length < 3) return;
    navigate(`/foil/${normalized}?role=player`);
  };

  return (
    <LobbyShell>
      <main className="mx-auto max-w-xl px-6 py-12 md:py-16">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Party
        </p>
        <h1 className="font-display text-4xl leading-[1.1] text-foreground md:text-5xl">
          Foil
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
          Invent fake answers to real trivia. Score when friends fall for your
          lie — and score more when you spot the truth yourself.
        </p>

        <section className="mt-12">
          <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            Host a table
          </p>
          <h2 className="font-display text-2xl text-foreground">
            How are you gathering?
          </h2>
          <div className="mt-4 flex flex-col gap-3">
            {TABLE_MODE_OPTIONS.map((opt) => (
              <OptionCard
                key={opt.id}
                selected={mode === opt.id}
                title={opt.title}
                blurb={opt.blurb}
                onClick={() => setMode(opt.id)}
              />
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl text-foreground">Category</h2>
          <div className="mt-4 flex flex-col gap-3">
            {CATEGORIES.map((c) => (
              <OptionCard
                key={c.id}
                selected={category === c.id}
                title={c.title}
                blurb={c.blurb}
                onClick={() => setCategory(c.id)}
              />
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl text-foreground">Rounds</h2>
          <div className="mt-4 flex gap-2">
            {[3, 5, 7].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRounds(n)}
                className="flex-1 border px-3 py-3 text-sm font-medium transition-colors"
                style={{
                  borderColor: rounds === n ? "#1E4D7B" : "#D9D6CF",
                  background:
                    rounds === n ? "rgba(30, 77, 123, 0.06)" : "#FAFAF8",
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={create}
          className="mt-10 w-full bg-primary px-6 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground hover:opacity-90"
        >
          Open host screen
        </button>

        <div className="my-7 flex items-center gap-4">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            or join on your phone
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={join} className="flex flex-col gap-3 sm:flex-row">
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Room code"
            className="flex-1 border border-border bg-card px-4 py-3 text-sm tracking-[0.2em] outline-none focus:border-primary"
            maxLength={8}
          />
          <button
            type="submit"
            className="border border-border px-6 py-3 text-[13px] font-medium hover:border-primary"
          >
            Join
          </button>
        </form>
        <p className="mt-3 text-[12px] text-muted-foreground">
          Enter the code from the shared board, then type your name.
        </p>
      </main>
    </LobbyShell>
  );
}
