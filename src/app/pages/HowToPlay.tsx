import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router";

const SECTIONS = [
  { id: "codenames", label: "Codenames" },
  { id: "codenames-classic", label: "Classic" },
  { id: "codenames-duet", label: "Duet" },
  { id: "codenames-sounding", label: "Sounding" },
  { id: "codenames-story", label: "Story" },
];

function RuleBlock({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-12">
      <h2 className="font-display text-3xl text-foreground md:text-4xl">
        {title}
      </h2>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 text-foreground">
      {items.map((item) => (
        <li key={item} className="pl-1 text-muted-foreground">
          <span className="text-foreground">{item}</span>
        </li>
      ))}
    </ol>
  );
}

export default function HowToPlayPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link
            to="/"
            className="font-display text-xl text-foreground md:text-2xl"
          >
            GAMEDEN
          </Link>
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            How to play
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
          Rules
        </p>
        <h1 className="font-display text-4xl leading-[1.1] text-foreground md:text-5xl">
          How to play
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          Clear rules for every table we ship — kept off the game screens so
          setup stays clean. Jump to a variation, then return to your room.
        </p>

        <nav className="mt-10 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="border border-border px-3 py-1.5 text-[12px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            >
              {s.label}
            </a>
          ))}
        </nav>

        <RuleBlock id="codenames" title="Codenames">
          <p>
            A word game of coded clues. One side knows which words matter; the
            other must touch the right ones — and avoid the assassin.
          </p>
          <p>
            On GAMEDEN you pick a variation, create a room, and open a{" "}
            <strong className="font-medium text-foreground">room display</strong>{" "}
            for the shared board. Private keys (or surveys) live on phones.
          </p>
        </RuleBlock>

        <RuleBlock id="codenames-classic" title="Classic">
          <p>
            Two teams — Crimson and Indigo. Each team has a spymaster who sees
            the full colour key, and operatives who see only the words.
          </p>
          <Steps
            items={[
              "Spymasters open the key link on their phones. Operatives watch the room display.",
              "On your turn, the spymaster gives one word and a number (how many board words relate).",
              "Operatives tap that many words on the board. Each tap counts down.",
              "Your own colour is a hit. A bystander or the other team’s agent still spends a guess — the turn ends only when the count hits zero (or you end it).",
              "The assassin ends the round immediately for the guessing team.",
              "First team to contact all of its agents wins.",
            ]}
          />
          <p className="pt-2">
            <strong className="font-medium text-foreground">Same floor:</strong>{" "}
            clues can stay verbal; tap freely to reveal.{" "}
            <strong className="font-medium text-foreground">Apart:</strong> use
            the on-screen clue bar and turns.
          </p>
        </RuleBlock>

        <RuleBlock id="codenames-duet" title="Duet">
          <p>
            Official two-player cooperative Codenames. You each hold a{" "}
            <strong className="font-medium text-foreground">different private key</strong>
            . Nine green agents on your key are the words{" "}
            <em>your partner</em> must find. Three blacks are assassins for that
            turn. Three agents overlap on both keys — fifteen unique contacts to
            win.
          </p>
          <Steps
            items={[
              "Open the room display on a shared screen. Each player opens Player A or Player B on a phone — never show your key.",
              "Same floor: look at your key, say a clue aloud, partner taps on the board. First tap starts the turn (one timer). No typing on the shared screen.",
              "Apart: type the clue on the display instead.",
              "Hits keep going — including agents from earlier clues. A bystander ends the turn. An assassin loses the mission.",
              "Contact all fifteen agents before timers run out. Seats alternate after each clue window.",
            ]}
          />
          <p className="pt-2">
            One of your assassins is an agent on your partner’s key — that
            tension is intentional. Memory fade (optional) softens old bystander
            reveals so the board stays readable.
          </p>
        </RuleBlock>

        <RuleBlock id="codenames-sounding" title="Sounding">
          <p>
            A fog-of-war partnership. Nobody ever holds the full map. Each turn
            the active player takes a{" "}
            <strong className="font-medium text-foreground">sounding</strong> —
            a short private reading of a few agents — then clues from that
            glimpse.
          </p>
          <Steps
            items={[
              "Room display for the board. Player A and Player B on phones.",
              "When it is your turn, your phone (or Show sounding on the display) highlights a survey.",
              "Same floor: say the clue aloud — first tap starts the turn. Apart: type the clue on the display.",
              "Agents stay in the constellation. A bystander ends the window. Assassin loses. Each clue spends one timer.",
              "Triangulation: clean exact hits unlock a four-agent survey next turn.",
              "False bearing: once per game, one survey tile is actually a bystander.",
            ]}
          />
          <p className="pt-2">
            Win by contacting all fifteen shared agents before timers run out.
            The constellation is your shared memory of the territory. Seat phones
            stay in sync when open as tabs on the same device; on separate phones,
            use <strong className="font-medium text-foreground">Show sounding</strong> on
            the room display while your partner looks away.
          </p>
        </RuleBlock>

        <RuleBlock id="codenames-story" title="Story">
          <p>
            Duet rules on themed boards.{" "}
            <strong className="font-medium text-foreground">
              The Mirror & the River
            </strong>{" "}
            is an eight-chapter pack — each chapter reshapes the word field and
            carries an epigraph. Clear a chapter to unlock the next.
          </p>
          <p>
            Same dual keys, timers, and assassin as Duet. Play for the narrative
            arc as much as the mission.
          </p>
        </RuleBlock>

        <div className="mt-16 border-t border-border pt-8">
          <Link
            to="/codenames"
            className="text-[13px] font-medium text-primary underline-offset-2 hover:underline"
          >
            ← Back to Codenames
          </Link>
        </div>
      </main>
    </div>
  );
}
