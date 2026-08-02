/** First authored mystery pack for Story variation. */
export const STORY_PACK_V1 = {
  id: "mirror-river",
  title: "The Mirror & the River",
  blurb: "A quiet mystery in eight boards. Every contact peels back a chapter.",
  chapters: [
    {
      n: 1,
      title: "The Window",
      epigraph: "Something watched from the glass before dawn.",
      themes: ["WINDOW", "MIRROR", "CLOCK", "FEATHER", "SHADOW", "KEY", "DOOR", "NIGHT"],
    },
    {
      n: 2,
      title: "Poison Hour",
      epigraph: "The clock did not strike. It sighed.",
      themes: ["POISON", "KING", "CROWN", "CUP", "RIVER", "BRIDGE", "MOON", "ASH"],
    },
    {
      n: 3,
      title: "River Mouth",
      epigraph: "What the water kept, the shore forgot.",
      themes: ["RIVER", "BOAT", "ANCHOR", "FOG", "LANTERN", "ROPE", "STONE", "WHALE"],
    },
    {
      n: 4,
      title: "Feather Fall",
      epigraph: "A single plume on the throne room floor.",
      themes: ["FEATHER", "BIRD", "WING", "TOWER", "STAFF", "SPELL", "IVORY", "CROWN"],
    },
    {
      n: 5,
      title: "The Second Mirror",
      epigraph: "It showed a room that was not this room.",
      themes: ["MIRROR", "PORTAL", "SHADOW", "MASK", "LABYRINTH", "THREAD", "NEEDLE", "VEIL"],
    },
    {
      n: 6,
      title: "King Without Name",
      epigraph: "He ruled a map with no borders.",
      themes: ["KING", "MAP", "COMPASS", "DESERT", "OASIS", "CROWN", "SWORD", "DUST"],
    },
    {
      n: 7,
      title: "Beneath the Bridge",
      epigraph: "Footsteps doubled. Then stopped.",
      themes: ["BRIDGE", "ECHO", "TUNNEL", "TORCH", "WOLF", "SILVER", "NIGHT", "BONE"],
    },
    {
      n: 8,
      title: "The Last Chapter",
      epigraph: "You already know who left the feather.",
      themes: ["MIRROR", "RIVER", "FEATHER", "WINDOW", "POISON", "KING", "SHADOW", "TRUTH"],
    },
  ],
} as const;

/** Prefer chapter theme words, then fill from the global pool. */
export function wordsForChapter(
  chapter: number,
  globalPool: string[]
): string[] {
  const ch =
    STORY_PACK_V1.chapters.find((c) => c.n === chapter) ??
    STORY_PACK_V1.chapters[0]!;
  const theme = [...ch.themes];
  const rest = globalPool.filter((w) => !theme.includes(w));
  return [...theme, ...rest];
}
