import { useState, useEffect, useRef } from "react";
import { motion, useInView, useScroll, useTransform } from "motion/react";
import { Menu, X, ArrowRight } from "lucide-react";
import { withBase } from "@/lib/basePath";

// ─── DATA ───────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "strategy", label: "Strategy" },
  { id: "cards", label: "Cards" },
  { id: "party", label: "Party" },
  { id: "word", label: "Word" },
  { id: "dice", label: "Dice" },
  { id: "twisted", label: "Variations" },
];

const GAMES = [
  {
    id: 1,
    name: "Poker",
    category: "cards",
    players: "2 – 8",
    time: "60 – 180 min",
    difficulty: "Hard",
    description:
      "Bluff, calculate, and read the table. The classic game of nerve — no mercy, no shortcuts.",
    twisted: false,
  },
  {
    id: 2,
    name: "Chess: Fog of War",
    category: "twisted",
    players: "2",
    time: "20 – 45 min",
    difficulty: "Expert",
    description:
      "You see only the squares your pieces can legally reach. Everything else is darkness.",
    twisted: true,
    original: "Chess",
  },
  {
    id: 3,
    name: "Uno Royale",
    category: "twisted",
    players: "4 – 12",
    time: "30 – 60 min",
    difficulty: "Medium",
    description:
      "Eliminate a player and their hand becomes community wild cards. Chaos is the point.",
    twisted: true,
    original: "Uno",
  },
  {
    id: 4,
    name: "Codenames",
    category: "word",
    players: "4 – 8",
    time: "15 – 30 min",
    difficulty: "Medium",
    description:
      "One word. Multiple meanings. Two teams racing to decode their agents before the other does.",
    twisted: false,
  },
  {
    id: 10,
    name: "Foil",
    category: "party",
    players: "3 – 8",
    time: "15 – 30 min",
    difficulty: "Easy",
    description:
      "Invent fake answers to real trivia. Fool friends for points — and score more when you pick the truth.",
    twisted: false,
  },
  {
    id: 5,
    name: "Catan: Speed Round",
    category: "twisted",
    players: "3 – 4",
    time: "25 – 40 min",
    difficulty: "Hard",
    description:
      "Same island. Same resources. Forty-five seconds per turn — no exceptions, no negotiations.",
    twisted: true,
    original: "Catan",
  },
  {
    id: 6,
    name: "Pictionary Relay",
    category: "twisted",
    players: "4 – 10",
    time: "20 – 40 min",
    difficulty: "Easy",
    description:
      "Fifteen seconds each. Pass the pad. Watch your masterpiece become something else entirely.",
    twisted: true,
    original: "Pictionary",
  },
  {
    id: 7,
    name: "Scrabble Blitz",
    category: "word",
    players: "2 – 4",
    time: "20 – 30 min",
    difficulty: "Medium",
    description:
      "Sixty-second turns. No dictionaries. No arguments. Play it or lose it.",
    twisted: false,
  },
  {
    id: 8,
    name: "Monopoly: Anarchy",
    category: "twisted",
    players: "3 – 6",
    time: "60 – 90 min",
    difficulty: "Easy",
    description:
      "No turns. A shared timer runs constantly. Everyone moves when they choose.",
    twisted: true,
    original: "Monopoly",
  },
  {
    id: 9,
    name: "Liar's Dice",
    category: "dice",
    players: "2 – 6",
    time: "15 – 25 min",
    difficulty: "Easy",
    description:
      "Hidden dice. Big bluffs. One called liar ends everything.",
    twisted: false,
  },
];

const VARIATIONS = [
  {
    name: "Chess: Fog of War",
    original: "Chess",
    twist:
      "The board is dark. Each player sees only the squares their pieces can legally move to. The rest is unknown territory.",
    players: "2 players",
    difficulty: "Expert",
  },
  {
    name: "Uno Royale",
    original: "Uno",
    twist:
      "When a player is eliminated, their entire hand is placed face-up at the centre. Any active player may use those cards as if they were their own.",
    players: "8 – 12 players",
    difficulty: "Chaotic",
  },
  {
    name: "Monopoly: Anarchy",
    original: "Monopoly",
    twist:
      "Turns are abolished. A single 30-second sand timer governs the table. Any player may roll and act when no one else is moving.",
    players: "3 – 6 players",
    difficulty: "Mayhem",
  },
];

const TONIGHTS_PICKS = [
  {
    id: 1,
    name: "Poker",
    tagline: "The table is set. Eight chairs remain.",
    badge: "No. 1 this week",
    href: "#game-1",
  },
  {
    id: 9,
    name: "Liar's Dice",
    tagline: "Trust no one. Bid everything.",
    badge: "Rising",
    href: "#game-9",
  },
  {
    id: 4,
    name: "Codenames",
    tagline: "One word to rule them all.",
    badge: "Fan favourite",
    href: "/codenames",
  },
  {
    id: 10,
    name: "Foil",
    tagline: "Forge the lie. Find the truth.",
    badge: "New",
    href: "/foil",
  },
];

const NAV_LINKS = [
  { label: "Games", href: "#games" },
  { label: "Variations", href: "#variations" },
  { label: "Tonight's picks", href: "#picks" },
  { label: "How to play", href: "/how-to-play" },
];

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2400&q=80";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function gameHref(game: (typeof GAMES)[0]) {
  if (game.id === 4) return withBase("/codenames");
  if (game.id === 10) return withBase("/foil");
  return `#game-${game.id}`;
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function GameCard({
  game,
  index,
}: {
  game: (typeof GAMES)[0];
  index: number;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.a
      ref={ref}
      href={gameHref(game)}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col border border-border bg-card p-6 transition-colors duration-300 hover:border-primary/40 md:p-7"
    >
      <div className="mb-6 flex items-start justify-between gap-3">
        <span className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground">
          {ROMAN[index] ?? index + 1}
        </span>
        {game.twisted && (
          <span className="border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Variation
          </span>
        )}
      </div>

      <h3 className="font-display text-2xl text-foreground transition-colors duration-300 group-hover:text-primary md:text-[1.65rem]">
        {game.name}
      </h3>
      {game.twisted && game.original && (
        <p className="mt-1.5 text-[12px] text-muted-foreground">
          Variant of {game.original}
        </p>
      )}
      <p className="mt-4 flex-1 text-[14px] leading-relaxed text-muted-foreground">
        {game.description}
      </p>

      <div className="mt-8 flex items-end justify-between gap-4 border-t border-border pt-4">
        <div className="text-[12px] leading-relaxed text-muted-foreground">
          <div>{game.players}</div>
          <div>{game.time}</div>
        </div>
        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-primary">
          View rules
          <ArrowRight
            size={13}
            strokeWidth={1.5}
            className="transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </motion.a>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  const filteredGames =
    activeCategory === "all"
      ? GAMES
      : GAMES.filter(
          (g) =>
            g.category === activeCategory ||
            (activeCategory === "twisted" && g.twisted)
        );

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground antialiased">
      {/* ── NAV ── */}
      <nav
        className="fixed inset-x-0 top-0 z-50 transition-all duration-500"
        style={{
          background: scrolled || menuOpen ? "rgba(243, 241, 236, 0.96)" : "transparent",
          backdropFilter: scrolled || menuOpen ? "blur(12px)" : "none",
          borderBottom:
            scrolled || menuOpen ? "1px solid #D9D6CF" : "1px solid transparent",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <a
            href="#"
            className="font-display text-xl tracking-wide md:text-2xl"
            style={{ color: scrolled || menuOpen ? "#1A1A18" : "#FAFAF8" }}
          >
            GAMEDEN
          </a>

          <div className="hidden items-center gap-10 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={withBase(link.href)}
                className="text-[13px] font-medium tracking-wide transition-opacity hover:opacity-70"
                style={{ color: scrolled ? "#6B6B66" : "rgba(250,250,248,0.78)" }}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#games"
              className="text-[13px] font-medium tracking-wide transition-opacity hover:opacity-80"
              style={{ color: scrolled ? "#1E4D7B" : "#FAFAF8" }}
            >
              Open a table
            </a>
          </div>

          <button
            className="md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
            style={{ color: scrolled || menuOpen ? "#1A1A18" : "#FAFAF8" }}
          >
            {menuOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
          </button>
        </div>

        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="border-b border-border bg-background px-6 pb-6 md:hidden"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={withBase(link.href)}
                className="block py-3 text-sm text-muted-foreground"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#games"
              onClick={() => setMenuOpen(false)}
              className="mt-2 inline-block text-sm font-medium text-primary"
            >
              Open a table
            </a>
          </motion.div>
        )}
      </nav>

      {/* ── HERO ── */}
      <section
        ref={heroRef}
        className="relative flex min-h-[100svh] items-end overflow-hidden"
      >
        <motion.div className="absolute inset-0" style={{ scale: bgScale, y: bgY }}>
          <img
            src={HERO_IMAGE}
            alt=""
            className="h-full w-full object-cover"
            style={{ filter: "saturate(0.55) brightness(0.72) contrast(1.05)" }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(26,26,24,0.35) 0%, rgba(26,26,24,0.25) 40%, rgba(26,26,24,0.72) 100%)",
            }}
          />
        </motion.div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-16 pt-32 md:pb-24 md:pt-40">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[clamp(3.5rem,12vw,8.5rem)] leading-[0.9] tracking-tight text-[#FAFAF8]"
          >
            GAMEDEN
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-md font-sans text-lg font-medium leading-snug text-[#FAFAF8]/95 md:text-xl"
          >
            Classics and quiet variations for the table tonight.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 max-w-md text-[15px] leading-relaxed text-[#FAFAF8]/70"
          >
            Standard rules when you want them. Thoughtful twists when you don’t.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <a
              href="#games"
              className="inline-flex items-center gap-2 bg-primary px-6 py-3 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
            >
              Browse games
              <ArrowRight size={15} strokeWidth={1.5} />
            </a>
            <a
              href="#variations"
              className="inline-flex items-center gap-2 border border-[#FAFAF8]/35 px-6 py-3 text-[13px] font-medium tracking-wide text-[#FAFAF8] transition-colors hover:border-[#FAFAF8]/70"
            >
              See variations
            </a>
          </motion.div>
        </div>
      </section>

      {/* ── GAMES (card grid) ── */}
      <section id="games" className="bg-background py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 max-w-xl">
            <h2 className="font-display text-4xl text-foreground md:text-5xl">
              What will you play?
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              Every classic in its finest form. Every variation with full rules
              and hosting guides.
            </p>
          </div>

          <div
            className="mb-10 flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
            role="tablist"
            aria-label="Game categories"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className="flex-shrink-0 border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors"
                  style={{
                    background: active ? "#1E4D7B" : "transparent",
                    borderColor: active ? "#1E4D7B" : "#D9D6CF",
                    color: active ? "#FAFAF8" : "#6B6B66",
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {filteredGames.map((game, i) => (
              <GameCard key={game.id} game={game} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ── VARIATIONS (two-column) ── */}
      <section id="variations" className="border-t border-border bg-card py-24 md:py-32">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-14 px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:items-start">
          <div className="lg:sticky lg:top-28">
            <div className="mb-5 flex items-center gap-3">
              <span className="block h-px w-8 bg-primary" />
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                Variations
              </p>
            </div>
            <h2 className="font-display text-4xl leading-[1.1] text-foreground md:text-5xl">
              The Same Game.
              <br />
              <span className="italic text-primary">A Different World.</span>
            </h2>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
              We took the games you know by heart and introduced one precise,
              deliberate change. The result is something entirely new — familiar
              enough to start in minutes, different enough to demand fresh thinking.
            </p>
            <a
              href="#games"
              onClick={() => setActiveCategory("twisted")}
              className="mt-8 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary transition-opacity hover:opacity-70"
            >
              View all variants
              <ArrowRight size={14} strokeWidth={1.5} />
            </a>
          </div>

          <div className="flex flex-col gap-4">
            {VARIATIONS.map((game, i) => (
              <motion.article
                key={game.name}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="border border-border bg-background p-6 transition-colors hover:border-primary/35 md:p-7"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Variant of {game.original}
                  </p>
                  <span className="border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    {game.difficulty}
                  </span>
                </div>
                <h3 className="font-display text-2xl text-foreground md:text-[1.65rem]">
                  {game.name}
                </h3>
                <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
                  {game.twist}
                </p>
                <p className="mt-5 text-[12px] text-muted-foreground">{game.players}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ── TONIGHT'S PICKS ── */}
      <section id="picks" className="border-t border-border bg-background py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <span className="block h-px w-8 bg-primary" />
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                  Tonight&apos;s picks
                </p>
              </div>
              <h2 className="font-display text-4xl text-foreground md:text-5xl">
                What the Table
                <br />
                Is Calling For
              </h2>
            </div>
            <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground md:pb-1 md:text-right">
              Curated by play frequency, community votes, and the collective
              instinct of 14,000+ nights.
            </p>
          </div>

          <div className="border-t border-border">
            {TONIGHTS_PICKS.map((pick, i) => (
              <motion.a
                key={pick.name}
                href={withBase(pick.href)}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                className="group flex items-center gap-5 border-b border-border py-7 sm:gap-8"
              >
                <span className="w-8 flex-shrink-0 text-[12px] tracking-wide text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl text-foreground transition-colors group-hover:text-primary md:text-2xl">
                    {pick.name}
                  </h3>
                  <p className="mt-1 text-[13px] text-muted-foreground">{pick.tagline}</p>
                </div>
                <span className="hidden flex-shrink-0 border border-border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground sm:inline-block">
                  {pick.badge}
                </span>
                <ArrowRight
                  size={16}
                  strokeWidth={1.5}
                  className="flex-shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-primary"
                />
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* ── CLOSING ── */}
      <section id="howto" className="border-t border-border bg-card py-24 md:py-28">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <h2 className="font-display text-4xl text-foreground md:text-5xl">
            The table is ready.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Gather your people. Choose a classic or a variation. Let the night unfold.
          </p>
          <a
            href="#games"
            className="mt-10 inline-flex items-center gap-2 bg-primary px-7 py-3.5 text-[13px] font-medium tracking-wide text-primary-foreground transition-opacity hover:opacity-90"
          >
            Open a table
            <ArrowRight size={15} strokeWidth={1.5} />
          </a>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <span className="font-display text-lg text-foreground">GAMEDEN</span>
          <div className="flex flex-wrap gap-8 text-[13px] text-muted-foreground">
            <a href="#games" className="transition-colors hover:text-foreground">
              Games
            </a>
            <a href="#variations" className="transition-colors hover:text-foreground">
              Variations
            </a>
            <a href="#picks" className="transition-colors hover:text-foreground">
              Tonight&apos;s picks
            </a>
          </div>
          <p className="text-[12px] text-muted-foreground">© 2026 GAMEDEN</p>
        </div>
      </footer>

      <style>{`
        .font-display { font-family: var(--font-display); }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
