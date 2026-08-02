export type CategoryId =
  | "plots"
  | "facts"
  | "caption"
  | "truth"
  | "rejects";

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

/**
 * Built for bluffing: surprising real answers, short enough to forge,
 * weird enough that a creative lie can still fool the table.
 */
export const CATEGORIES: Category[] = [
  {
    id: "plots",
    title: "Movie Plots",
    blurb:
      "Working titles, half-remembered details, and film trivia made for a confident lie.",
    prompts: [
      {
        id: "plots-1",
        prompt:
          "Before Woody the cowboy, Pixar’s early reel starred a tin toy. What was his name?",
        answer: "Tinny",
      },
      {
        id: "plots-2",
        prompt: "An early working title for Back to the Future was what?",
        answer: "Spaceman From Pluto",
      },
      {
        id: "plots-3",
        prompt:
          "The mechanical shark on the Jaws set was nicknamed what by the crew?",
        answer: "Bruce",
      },
      {
        id: "plots-4",
        prompt:
          "In Home Alone, what do Harry and Marv call their burglar duo?",
        answer: "The Wet Bandits",
      },
      {
        id: "plots-5",
        prompt: "What company does Neo work for at the start of The Matrix?",
        answer: "MetaCortex",
      },
      {
        id: "plots-6",
        prompt:
          "In Casablanca, what song does Rick tell Sam never to play again?",
        answer: "As Time Goes By",
      },
      {
        id: "plots-7",
        prompt: "In Back to the Future, what is Doc Brown’s dog named?",
        answer: "Einstein",
      },
      {
        id: "plots-8",
        prompt:
          "In The Princess Bride, what is the name of Inigo Montoya’s father?",
        answer: "Domingo",
      },
      {
        id: "plots-9",
        prompt:
          "In Jurassic Park, the dinosaur DNA is smuggled out inside a can of what brand?",
        answer: "Barbasol",
      },
      {
        id: "plots-10",
        prompt:
          "In The Godfather, what animal’s head famously ends up in a movie producer’s bed?",
        answer: "A horse",
      },
    ],
  },
  {
    id: "facts",
    title: "Random Facts",
    blurb:
      "Weird-but-true oddities. If it sounds invented, invent something that sounds truer.",
    prompts: [
      {
        id: "facts-1",
        prompt: "What is a group of flamingos called?",
        answer: "A flamboyance",
      },
      {
        id: "facts-2",
        prompt: "What color is a polar bear’s skin under the fur?",
        answer: "Black",
      },
      {
        id: "facts-3",
        prompt: "How many hearts does an octopus have?",
        answer: "Three",
      },
      {
        id: "facts-4",
        prompt: "What is Scotland’s national animal?",
        answer: "The unicorn",
      },
      {
        id: "facts-5",
        prompt:
          "The designer of the Pringles can had part of his ashes buried in what?",
        answer: "A Pringles can",
      },
      {
        id: "facts-6",
        prompt:
          "In Switzerland it is illegal to own just one of which common pet?",
        answer: "A guinea pig",
      },
      {
        id: "facts-7",
        prompt:
          "The jokingly long name for the fear of long words is what?",
        answer: "Hippopotomonstrosesquipedaliophobia",
      },
      {
        id: "facts-8",
        prompt: "Where is a shrimp’s heart located?",
        answer: "In its head",
      },
      {
        id: "facts-9",
        prompt:
          "Honey sealed in ancient Egyptian tombs was discovered, centuries later, to still be what?",
        answer: "Edible",
      },
      {
        id: "facts-10",
        prompt: "Wombat droppings are famous for being which shape?",
        answer: "Cubes",
      },
    ],
  },
  {
    id: "caption",
    title: "Caption This!",
    blurb:
      "Headlines, poster lines, and titles that actually ran — forge the one that should have.",
    prompts: [
      {
        id: "caption-1",
        prompt:
          "The most famous Dogs Playing Poker painting (spilled drink, accusing look) is titled what?",
        answer: "A Friend in Need",
      },
      {
        id: "caption-2",
        prompt:
          "During New York’s 1970s fiscal crisis, the Daily News ran which blunt headline about President Ford?",
        answer: "FORD TO CITY: DROP DEAD",
      },
      {
        id: "caption-3",
        prompt:
          "René Magritte’s painting of a pipe includes French text meaning what in English?",
        answer: "This is not a pipe",
      },
      {
        id: "caption-4",
        prompt:
          "The WWII “Rosie” flexing-arm poster is captioned with which four words?",
        answer: "We Can Do It!",
      },
      {
        id: "caption-5",
        prompt:
          "The first characters successfully sent over ARPANET (before the crash) were which two letters?",
        answer: "LO",
      },
      {
        id: "caption-6",
        prompt:
          "After Banksy’s Girl with Balloon shredded itself at auction, the piece was renamed what?",
        answer: "Love Is in the Bin",
      },
      {
        id: "caption-7",
        prompt:
          "The infamous wrong-election headline “Dewey Defeats Truman” ran in which newspaper?",
        answer: "Chicago Daily Tribune",
      },
      {
        id: "caption-8",
        prompt:
          "The “Uncle Sam Wants You” recruitment poster asks you to join which U.S. force?",
        answer: "The U.S. Army",
      },
      {
        id: "caption-9",
        prompt:
          "The wartime “Keep Calm and Carry On” poster was designed for which country?",
        answer: "Britain",
      },
      {
        id: "caption-10",
        prompt:
          "Shepard Fairey’s Obama poster is captioned with which single word under the portrait?",
        answer: "HOPE",
      },
    ],
  },
  {
    id: "truth",
    title: "The Truth Comes Out",
    blurb:
      "Petty, human, slightly embarrassing truths — perfect cover for a stylish lie.",
    prompts: [
      {
        id: "truth-1",
        prompt:
          "Which country offered Albert Einstein its presidency — an offer he declined?",
        answer: "Israel",
      },
      {
        id: "truth-2",
        prompt: "Lady Gaga’s surname at birth is what?",
        answer: "Germanotta",
      },
      {
        id: "truth-3",
        prompt:
          "Before acting full-time, Harrison Ford paid the bills as a what?",
        answer: "Carpenter",
      },
      {
        id: "truth-4",
        prompt:
          "Steve Jobs’s black turtlenecks were made by which designer?",
        answer: "Issey Miyake",
      },
      {
        id: "truth-5",
        prompt: "Rihanna’s real first name is what?",
        answer: "Robyn",
      },
      {
        id: "truth-6",
        prompt:
          "Walt Disney’s mouse was almost named what, before Mickey?",
        answer: "Mortimer",
      },
      {
        id: "truth-7",
        prompt:
          "What instrument does Woody Allen still perform jazz on in public?",
        answer: "Clarinet",
      },
      {
        id: "truth-8",
        prompt:
          "Maya Angelou was the first Black woman to hold which job in San Francisco?",
        answer: "Streetcar conductor",
      },
      {
        id: "truth-9",
        prompt:
          "Elvis’s favorite sandwich famously combined peanut butter, banana, and what else?",
        answer: "Bacon",
      },
      {
        id: "truth-10",
        prompt:
          "Mark Zuckerberg’s early Facebook uniform was mostly which color of T-shirt?",
        answer: "Gray",
      },
    ],
  },
  {
    id: "rejects",
    title: "Almost Famous",
    blurb:
      "Rejected names and near-misses — history’s first drafts, ready to be faked.",
    prompts: [
      {
        id: "rejects-1",
        prompt:
          "Before Google, Larry and Sergey’s search project was called what?",
        answer: "BackRub",
      },
      {
        id: "rejects-2",
        prompt: "Nike began life under which earlier company name?",
        answer: "Blue Ribbon Sports",
      },
      {
        id: "rejects-3",
        prompt:
          "Jeff Bezos almost named Amazon “Cadabra,” until people misheard it as what?",
        answer: "Cadaver",
      },
      {
        id: "rejects-4",
        prompt:
          "Before they were The Beatles, John Lennon’s school band was called what?",
        answer: "The Quarrymen",
      },
      {
        id: "rejects-5",
        prompt: "Twitter’s early stripped-down code name was spelled how?",
        answer: "Twttr",
      },
      {
        id: "rejects-6",
        prompt:
          "Apple’s internal codename for the original iPhone project was what?",
        answer: "Purple",
      },
      {
        id: "rejects-7",
        prompt: "Before it was Instagram, the app was called what?",
        answer: "Burbn",
      },
      {
        id: "rejects-8",
        prompt:
          "Starbucks was almost named after which ship from Moby-Dick?",
        answer: "Pequod",
      },
      {
        id: "rejects-9",
        prompt:
          "YouTube’s founders first considered which dating-site-ish name before YouTube?",
        answer: "Tune In Hook Up",
      },
      {
        id: "rejects-10",
        prompt:
          "Before “eBay,” the site Pierre Omidyar launched was called what?",
        answer: "AuctionWeb",
      },
    ],
  },
];

export function getCategory(id: CategoryId): Category {
  const c = CATEGORIES.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category: ${id}`);
  return c;
}
