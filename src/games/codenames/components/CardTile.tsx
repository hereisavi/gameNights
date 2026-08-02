import type { CSSProperties } from "react";
import type { Card, CardType, Role } from "../engine/types";
import { keyTypeForSeat } from "../engine/generateBoard";

const KEY_STYLES: Record<CardType, { bg: string; fg: string }> = {
  red: { bg: "#C47878", fg: "#FAFAF8" },
  blue: { bg: "#5A82A8", fg: "#FAFAF8" },
  agent: { bg: "#5A8F6E", fg: "#FAFAF8" },
  bystander: { bg: "#D9D0BE", fg: "#1A1A18" },
  assassin: { bg: "#2C2C2A", fg: "#FAFAF8" },
};

const REVEALED_STYLES: Record<
  CardType,
  { bg: string; fg: string; pattern: string }
> = {
  red: {
    bg: "#8B3A3A",
    fg: "#FAFAF8",
    pattern:
      "repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(255,255,255,0.1) 5px, rgba(255,255,255,0.1) 10px)",
  },
  blue: {
    bg: "#1E4D7B",
    fg: "#FAFAF8",
    pattern:
      "repeating-linear-gradient(-45deg, transparent, transparent 5px, rgba(255,255,255,0.1) 5px, rgba(255,255,255,0.1) 10px)",
  },
  agent: {
    bg: "#3D6B4F",
    fg: "#FAFAF8",
    pattern:
      "repeating-linear-gradient(90deg, transparent, transparent 6px, rgba(255,255,255,0.08) 6px, rgba(255,255,255,0.08) 12px)",
  },
  bystander: {
    bg: "#B8AE9A",
    fg: "#1A1A18",
    pattern: "none",
  },
  assassin: {
    bg: "#1A1A18",
    fg: "#FAFAF8",
    pattern:
      "radial-gradient(circle at 28% 28%, rgba(250,250,248,0.18) 0 2px, transparent 3px)",
  },
};

function TypeMark({ type }: { type: CardType }) {
  const label =
    type === "red"
      ? "●"
      : type === "blue"
        ? "■"
        : type === "agent"
          ? "◆"
          : type === "assassin"
            ? "✕"
            : "○";
  return (
    <span className="text-[10px] opacity-90" aria-hidden>
      {label}
    </span>
  );
}

function privateKeyType(card: Card, role: Role): CardType | null {
  if (role === "spymaster") return card.type;
  // Dual-key seats only — Sounding has no sideA/sideB (survey highlights instead)
  if (role === "player-a" && card.sideA) return keyTypeForSeat(card, "a");
  if (role === "player-b" && card.sideB) return keyTypeForSeat(card, "b");
  return null;
}

interface CardTileProps {
  card: Card;
  role: Role;
  interactive: boolean;
  faded?: boolean;
  /** Sounding: highlight this card as part of the active survey. */
  surveyed?: boolean;
  constellationIndex?: number;
  onReveal?: (id: number) => void;
}

export function CardTile({
  card,
  role,
  interactive,
  faded,
  surveyed,
  constellationIndex,
  onReveal,
}: CardTileProps) {
  let style: CSSProperties;
  const keyType = privateKeyType(card, role);
  const showKey = keyType !== null && !card.revealed;

  if (faded && card.revealed && card.type === "bystander") {
    style = {
      background: "#E8E5DE",
      color: "#A8A49A",
      borderColor: "#D9D6CF",
      opacity: 0.55,
    };
  } else if (card.revealed) {
    const s = REVEALED_STYLES[card.type];
    style = {
      background: s.bg,
      color: s.fg,
      backgroundImage: s.pattern,
      borderColor: s.bg,
    };
  } else if (showKey && keyType) {
    const s = KEY_STYLES[keyType];
    style = {
      background: s.bg,
      color: s.fg,
      borderColor: s.bg,
    };
  } else if (surveyed) {
    style = {
      background: "#5A8F6E",
      color: "#FAFAF8",
      borderColor: "#3D6B4F",
      boxShadow: "inset 0 0 0 2px rgba(250,250,248,0.35)",
    };
  } else {
    style = {
      background: "#FAFAF8",
      color: "#1A1A18",
      borderColor: "#D9D6CF",
    };
  }

  const markType = card.revealed && !faded ? card.type : keyType;

  return (
    <button
      type="button"
      disabled={!interactive || card.revealed}
      onClick={() => onReveal?.(card.id)}
      data-card-id={card.id}
      className="relative flex aspect-[5/3] w-full flex-col items-center justify-center rounded-md border px-1.5 text-center transition-transform enabled:hover:-translate-y-0.5 enabled:hover:brightness-[1.03] enabled:active:scale-[0.98] disabled:cursor-default"
      style={style}
      aria-label={
        faded
          ? `${card.word}, faded from memory`
          : card.revealed
            ? `${card.word}, ${card.type}`
            : surveyed
              ? `${card.word}, survey reading`
              : keyType
                ? `${card.word}, ${keyType}`
                : card.word
      }
    >
      {(markType && (showKey || (card.revealed && !faded))) && (
        <span className="absolute left-1.5 top-1.5">
          <TypeMark type={markType} />
        </span>
      )}
      {surveyed && !card.revealed && !showKey && (
        <span className="absolute left-1.5 top-1.5 text-[10px] opacity-90" aria-hidden>
          ◆
        </span>
      )}
      {constellationIndex !== undefined && constellationIndex >= 0 && (
        <span
          className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-medium text-primary-foreground"
          style={{ background: "#1E4D7B" }}
        >
          {constellationIndex + 1}
        </span>
      )}
      <span
        className="font-sans text-[11px] font-semibold uppercase leading-tight tracking-wide sm:text-sm md:text-base"
        style={faded ? { filter: "blur(3px)" } : undefined}
      >
        {faded ? "····" : card.word}
      </span>
    </button>
  );
}
