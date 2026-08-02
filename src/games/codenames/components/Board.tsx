import type { Card, Role } from "../engine/types";
import { CardTile } from "./CardTile";

interface BoardProps {
  cards: Card[];
  role: Role;
  interactive: boolean;
  fadedIds?: number[];
  surveyIds?: number[];
  /** Map card id → constellation clue index for badges. */
  constellationMap?: Map<number, number>;
  onReveal?: (id: number) => void;
}

export function Board({
  cards,
  role,
  interactive,
  fadedIds = [],
  surveyIds = [],
  constellationMap,
  onReveal,
}: BoardProps) {
  const surveySet = new Set(surveyIds);

  return (
    <div
      className="grid grid-cols-5 gap-2 sm:gap-3"
      role="grid"
      aria-label="Codenames board"
    >
      {cards.map((card) => (
        <CardTile
          key={card.id}
          card={card}
          role={role}
          interactive={interactive}
          faded={fadedIds.includes(card.id)}
          surveyed={surveySet.has(card.id)}
          constellationIndex={constellationMap?.get(card.id)}
          onReveal={onReveal}
        />
      ))}
    </div>
  );
}
