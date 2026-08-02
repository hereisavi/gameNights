export type CategoryId =
  | "atlas"
  | "ledger"
  | "kitchen"
  | "salon"
  | "rumor";

export interface PromptCard {
  id: string;
  prompt: string;
  /** The authentic answer mixed among foils. */
  answer: string;
}

export interface Category {
  id: CategoryId;
  title: string;
  blurb: string;
  prompts: PromptCard[];
}

export const CATEGORIES: Category[] = [
  {
    id: "atlas",
    title: "Atlas",
    blurb: "Geography, cities, and the shape of the world.",
    prompts: [
      {
        id: "atlas-1",
        prompt: "Which country has the most time zones?",
        answer: "France",
      },
      {
        id: "atlas-2",
        prompt: "What is the only country that is also a continent?",
        answer: "Australia",
      },
      {
        id: "atlas-3",
        prompt: "Which city is farther north: Edinburgh or Moscow?",
        answer: "Edinburgh",
      },
      {
        id: "atlas-4",
        prompt: "What is the largest island in the Mediterranean?",
        answer: "Sicily",
      },
      {
        id: "atlas-5",
        prompt: "Which African capital sits at the highest elevation?",
        answer: "Addis Ababa",
      },
      {
        id: "atlas-6",
        prompt: "The Dead Sea borders Israel and which other country?",
        answer: "Jordan",
      },
      {
        id: "atlas-7",
        prompt: "Which U.S. state has the most active volcanoes?",
        answer: "Alaska",
      },
      {
        id: "atlas-8",
        prompt: "What is the southernmost capital city in the world?",
        answer: "Wellington",
      },
      {
        id: "atlas-9",
        prompt: "Which river flows through Baghdad?",
        answer: "The Tigris",
      },
      {
        id: "atlas-10",
        prompt: "Istanbul spans two continents. Name them.",
        answer: "Europe and Asia",
      },
    ],
  },
  {
    id: "ledger",
    title: "Ledger",
    blurb: "History, inventors, and names that stuck.",
    prompts: [
      {
        id: "ledger-1",
        prompt: "Who was the first person to win two Nobel Prizes?",
        answer: "Marie Curie",
      },
      {
        id: "ledger-2",
        prompt: "In which year did the Berlin Wall fall?",
        answer: "1989",
      },
      {
        id: "ledger-3",
        prompt: "Which empire built Machu Picchu?",
        answer: "The Inca",
      },
      {
        id: "ledger-4",
        prompt: "Who wrote the Federalist Papers with Hamilton and Jay?",
        answer: "James Madison",
      },
      {
        id: "ledger-5",
        prompt: "What was the name of the ship Darwin sailed on?",
        answer: "HMS Beagle",
      },
      {
        id: "ledger-6",
        prompt: "Which pharaoh’s tomb did Howard Carter open in 1922?",
        answer: "Tutankhamun",
      },
      {
        id: "ledger-7",
        prompt: "The printing press is credited to which inventor?",
        answer: "Johannes Gutenberg",
      },
      {
        id: "ledger-8",
        prompt: "Which war ended with the Treaty of Versailles?",
        answer: "World War I",
      },
      {
        id: "ledger-9",
        prompt: "Who was Cleopatra’s partner at the Battle of Actium?",
        answer: "Mark Antony",
      },
      {
        id: "ledger-10",
        prompt: "What city was capital of the Byzantine Empire?",
        answer: "Constantinople",
      },
    ],
  },
  {
    id: "kitchen",
    title: "Kitchen",
    blurb: "Food, drink, and what ends up on the plate.",
    prompts: [
      {
        id: "kitchen-1",
        prompt: "What spice comes from the dried stigma of a crocus flower?",
        answer: "Saffron",
      },
      {
        id: "kitchen-2",
        prompt: "Which nut is used to make marzipan?",
        answer: "Almond",
      },
      {
        id: "kitchen-3",
        prompt: "Prosecco is traditionally produced in which country?",
        answer: "Italy",
      },
      {
        id: "kitchen-4",
        prompt: "What is the main ingredient in traditional hummus?",
        answer: "Chickpeas",
      },
      {
        id: "kitchen-5",
        prompt: "Which fruit is dried to make prunes?",
        answer: "Plums",
      },
      {
        id: "kitchen-6",
        prompt: "Wasabi is traditionally made from which plant’s rhizome?",
        answer: "Wasabi (Japanese horseradish)",
      },
      {
        id: "kitchen-7",
        prompt: "Roquefort cheese is aged in caves in which country?",
        answer: "France",
      },
      {
        id: "kitchen-8",
        prompt: "What cocktail is gin, vermouth, and an olive or lemon twist?",
        answer: "Martini",
      },
      {
        id: "kitchen-9",
        prompt: "Which grain is sushi rice?",
        answer: "Short-grain japonica rice",
      },
      {
        id: "kitchen-10",
        prompt: "The Scoville scale measures what?",
        answer: "Chili heat (capsaicin)",
      },
    ],
  },
  {
    id: "salon",
    title: "Salon",
    blurb: "Art, books, music, and culture worth arguing about.",
    prompts: [
      {
        id: "salon-1",
        prompt: "Who painted The Persistence of Memory (the melting clocks)?",
        answer: "Salvador Dalí",
      },
      {
        id: "salon-2",
        prompt: "Which novel opens with “Call me Ishmael”?",
        answer: "Moby-Dick",
      },
      {
        id: "salon-3",
        prompt: "The Louvre’s most famous smile belongs to which painting?",
        answer: "Mona Lisa",
      },
      {
        id: "salon-4",
        prompt: "Who composed The Four Seasons?",
        answer: "Antonio Vivaldi",
      },
      {
        id: "salon-5",
        prompt: "Which Shakespeare play features the line “To be, or not to be”?",
        answer: "Hamlet",
      },
      {
        id: "salon-6",
        prompt: "Frank Lloyd Wright designed which famous house over a waterfall?",
        answer: "Fallingwater",
      },
      {
        id: "salon-7",
        prompt: "Which artist cut off part of his own ear?",
        answer: "Vincent van Gogh",
      },
      {
        id: "salon-8",
        prompt: "The Nutcracker ballet is set to music by which composer?",
        answer: "Tchaikovsky",
      },
      {
        id: "salon-9",
        prompt: "Who wrote Pride and Prejudice?",
        answer: "Jane Austen",
      },
      {
        id: "salon-10",
        prompt: "Guernica was painted in response to which war?",
        answer: "The Spanish Civil War",
      },
    ],
  },
  {
    id: "rumor",
    title: "Rumor",
    blurb: "Pop culture, odd facts, and things that sound made up.",
    prompts: [
      {
        id: "rumor-1",
        prompt: "What is the name of the coffee shop in Friends?",
        answer: "Central Perk",
      },
      {
        id: "rumor-2",
        prompt: "How many keys are on a standard full-size piano?",
        answer: "88",
      },
      {
        id: "rumor-3",
        prompt: "A group of flamingos is called what?",
        answer: "A flamboyance",
      },
      {
        id: "rumor-4",
        prompt: "Which planet has the most moons (as currently counted)?",
        answer: "Saturn",
      },
      {
        id: "rumor-5",
        prompt: "What does the “DC” in Washington, D.C. stand for?",
        answer: "District of Columbia",
      },
      {
        id: "rumor-6",
        prompt: "How many hearts does an octopus have?",
        answer: "Three",
      },
      {
        id: "rumor-7",
        prompt: "What is the highest-grossing film of all time (unadjusted)?",
        answer: "Avatar",
      },
      {
        id: "rumor-8",
        prompt: "Which board game includes the characters Miss Scarlet and Colonel Mustard?",
        answer: "Clue (Cluedo)",
      },
      {
        id: "rumor-9",
        prompt: "What color is a polar bear’s skin under the fur?",
        answer: "Black",
      },
      {
        id: "rumor-10",
        prompt: "The fear of long words is playfully called what?",
        answer: "Hippopotomonstrosesquipedaliophobia",
      },
    ],
  },
];

export function getCategory(id: CategoryId): Category {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category: ${id}`);
  return c;
}
