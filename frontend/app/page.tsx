import Link from "next/link";
import {
  BoltIcon,
  CarpenterIcon,
  ConstructionIcon,
  EditNoteIcon,
  HandshakeIcon,
  HandymanIcon,
  HomeIcon,
  MajstrujMark,
  PaintIcon,
  RoofingIcon,
  VerifiedUserIcon,
  WaterDropIcon,
} from "./components/Icons";
import PwaInstallCard from "./components/PwaInstallCard";
import SiteFooter from "./components/SiteFooter";

const steps = [
  {
    title: "1. Zadáte požiadavku",
    description: "Popíšete prácu, lokalitu a termín za menej než dve minúty.",
    icon: EditNoteIcon,
  },
  {
    title: "2. Porovnáte ponuky",
    description: "Overení majstri vám pošlú transparentné cenové odhady.",
    icon: VerifiedUserIcon,
  },
  {
    title: "3. Dohodnete termín",
    description:
      "Vyberiete si najlepšie hodnoteného remeselníka a sledujete priebeh.",
    icon: HandshakeIcon,
  },
];

const categories = [
  {
    label: "Elektrikár",
    slug: "elektrikar",
    desc: "Rozvádzače, zásuvky, revízie",
    icon: BoltIcon,
  },
  {
    label: "Vodár",
    slug: "vodar",
    desc: "Rozvody vody, kotly, batérie",
    icon: WaterDropIcon,
  },
  {
    label: "Stolár",
    slug: "stolar",
    desc: "Kuchyne, dvere, montáže",
    icon: CarpenterIcon,
  },
  {
    label: "Maliar",
    slug: "maliar",
    desc: "Byty, stierky, fasády",
    icon: PaintIcon,
  },
  {
    label: "Murár",
    slug: "murar",
    desc: "Kúpeľne, priečky, dlažby",
    icon: ConstructionIcon,
  },
  {
    label: "Strechár",
    slug: "strechar",
    desc: "Krytiny, žľaby, opravy",
    icon: RoofingIcon,
  },
];

export default function Home() {
  return (
    <div className="min-h-dvh w-full bg-light-surface flex flex-col overflow-x-hidden">
      {/* Top Dark Architectural Hero (full-width on desktop, 1:1 on mobile) */}
      <header className="relative bg-carbon-steel overflow-hidden">
        {/* Subtle blueprint grid across hero */}
        <div
          aria-hidden="true"
          className="hi-blueprint-grid absolute inset-0 z-0 opacity-30 pointer-events-none"
        />

        {/* 3 Layered Sharp Diagonal Geometric Bands */}
        <svg
          className="absolute top-0 right-0 w-[260px] h-[250px] md:w-[440px] md:h-[400px] lg:w-[580px] lg:h-[490px] z-[1] pointer-events-none select-none"
          viewBox="0 0 260 250"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <polygon
            points="88,0 260,0 260,178 192,246 88,142"
            className="text-charcoal"
            fill="currentColor"
          />
          <polygon
            points="148,0 260,0 260,126 190,196 148,154"
            className="text-warm-bronze"
            fill="currentColor"
          />
          <polygon
            points="204,0 260,0 260,72 224,108 204,88"
            className="text-craft-amber"
            fill="currentColor"
          />
        </svg>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 md:px-10 lg:px-12 pt-6 pb-8 md:pt-8 md:pb-14 lg:pb-20 flex flex-col gap-7 md:gap-12 lg:gap-14">
          {/* Top Navigation Bar */}
          <nav
            aria-label="Hlavná navigácia"
            className="flex items-center justify-between gap-4 min-h-[40px]"
          >
            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber rounded-[6px]"
            >
              <div
                className="w-9 h-9 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <MajstrujMark />
              </div>
              <span className="font-display text-[20px] leading-[26px] font-bold text-light-surface tracking-[-0.015em]">
                Majstruj<span className="text-craft-amber">.</span>
              </span>
            </Link>

            {/* Desktop center nav links */}
            <div className="hidden md:flex items-center gap-7 text-[14px] font-medium text-dark-on-surface-variant">
              <Link
                href="#how-it-works-heading"
                className="hover:text-light-surface transition-colors duration-150"
              >
                Ako to funguje
              </Link>
              <Link
                href="#categories-heading"
                className="hover:text-light-surface transition-colors duration-150"
              >
                Oblasti remesiel
              </Link>
              <Link
                href="#pwa-heading"
                className="hover:text-light-surface transition-colors duration-150"
              >
                Mobilná PWA
              </Link>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/prihlasenie"
                className="text-[13px] md:text-[14px] leading-[18px] font-medium text-light-surface hover:text-craft-amber transition-colors duration-150 py-1.5 px-2.5 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
              >
                Prihlásiť sa
              </Link>
              <Link
                href="/registracia"
                className="hidden md:inline-flex items-center justify-center h-9 px-4 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] font-semibold hover:opacity-90 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-surface"
              >
                Vytvoriť účet
              </Link>
            </div>
          </nav>

          {/* Hero Grid: Copy + Desktop Role Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-12 lg:items-center">
            {/* Left column */}
            <div className="lg:col-span-7 flex flex-col gap-5 md:gap-6">
              <div className="flex flex-col gap-2.5 md:gap-4 max-w-[330px] sm:max-w-[540px] lg:max-w-[600px]">
                <h1 className="font-display text-[28px] leading-[34px] md:text-[42px] md:leading-[48px] lg:text-[52px] lg:leading-[56px] tracking-[-0.025em] font-bold text-light-surface text-balance">
                  Overení remeselníci pre váš domov
                </h1>
                <p className="text-[15px] leading-[22px] md:text-[17px] md:leading-[26px] text-dark-on-surface-variant text-pretty max-w-[48ch]">
                  Spojte sa s majstrami z vášho okolia alebo získajte nové
                  zákazky bez zbytočného čakania.
                </p>
              </div>

              {/* Split CTA */}
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 pt-1">
                <Link
                  href="/registracia?role=homeowner"
                  className="inline-flex items-center justify-center min-h-[48px] px-3 sm:px-6 sm:min-w-[185px] py-2 rounded-[8px] bg-craft-amber text-on-craft-amber text-[13px] md:text-[15px] leading-[20px] font-semibold transition-opacity duration-150 hover:opacity-90 active:scale-[0.99] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-surface"
                >
                  Hľadám majstra
                </Link>
                <Link
                  href="/registracia?role=craftsman"
                  className="inline-flex items-center justify-center min-h-[48px] px-3 sm:px-6 sm:min-w-[185px] py-2 rounded-[8px] bg-charcoal text-light-surface border border-dark-outline text-[13px] md:text-[15px] leading-[20px] font-semibold transition-colors duration-150 hover:border-craft-amber active:scale-[0.99] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-craft-amber"
                >
                  Som remeselník
                </Link>
              </div>

              {/* Functional trust notes (tablet & desktop) */}
              <div className="hidden md:flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-[13px] text-dark-on-surface-variant">
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-craft-amber" />
                  Zadanie zadarmo
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-craft-amber" />
                  Priamy kontakt s majstrom
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-craft-amber" />
                  Celé Slovensko
                </span>
              </div>
            </div>

            {/* Right column: Architectural 2-role overview (desktop only) */}
            <aside
              aria-label="Prehľad pre zákazníkov a remeselníkov"
              className="hidden lg:flex lg:col-span-5 flex-col gap-3 rounded-[12px] bg-charcoal/90 border border-dark-outline p-6 backdrop-blur-sm"
            >
              <Link
                href="/registracia?role=homeowner"
                className="group p-4 rounded-[10px] bg-carbon-steel/70 border border-dark-outline hover:border-craft-amber transition-colors duration-150 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center text-craft-amber">
                      <HomeIcon />
                    </span>
                    <span className="font-display text-[16px] font-semibold text-light-surface">
                      Pre zákazníkov
                    </span>
                  </div>
                  <span className="text-[12px] font-medium text-craft-amber group-hover:translate-x-0.5 transition-transform duration-150">
                    Zaregistrovať sa →
                  </span>
                </div>
                <ul className="flex flex-col gap-1 text-[13px] leading-[19px] text-dark-on-surface-variant pl-1">
                  <li>Zadanie práce do dvoch minút</li>
                  <li>Porovnanie ponúk a termínov na jednom mieste</li>
                  <li>Overené hodnotenia od reálnych klientov</li>
                </ul>
              </Link>

              <Link
                href="/registracia?role=craftsman"
                className="group p-4 rounded-[10px] bg-carbon-steel/70 border border-dark-outline hover:border-craft-amber transition-colors duration-150 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center text-craft-amber">
                      <HandymanIcon />
                    </span>
                    <span className="font-display text-[16px] font-semibold text-light-surface">
                      Pre remeselníkov
                    </span>
                  </div>
                  <span className="text-[12px] font-medium text-craft-amber group-hover:translate-x-0.5 transition-transform duration-150">
                    Vytvoriť profil →
                  </span>
                </div>
                <ul className="flex flex-col gap-1 text-[13px] leading-[19px] text-dark-on-surface-variant pl-1">
                  <li>Konkrétne dopyty priamo vo vašom okrese</li>
                  <li>Priamy kontakt bez sprostredkovateľských prirážok</li>
                  <li>Budovanie referencií po každej zákazke</li>
                </ul>
              </Link>
            </aside>
          </div>
        </div>
      </header>

      {/* Full-width Diagonal Angle Cut Transition */}
      <div className="w-full bg-carbon-steel leading-none -mb-px" aria-hidden="true">
        <svg
          className="w-full h-7 md:h-12 lg:h-14 block text-light-surface"
          viewBox="0 0 390 28"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <polygon points="0,28 390,0 390,28" fill="currentColor" />
        </svg>
      </div>

      {/* Main White Content Sheet */}
      <main className="flex-1 bg-light-surface">
        <div className="w-full max-w-6xl mx-auto px-6 md:px-10 lg:px-12 pt-5 pb-10 md:pt-12 md:pb-16 lg:pb-20 flex flex-col gap-9 md:gap-14 lg:gap-16">
          {/* Section 1: 3 Steps */}
          <section
            aria-labelledby="how-it-works-heading"
            className="flex flex-col gap-4 md:gap-6"
          >
            <div className="flex flex-col gap-1.5">
              <h2
                id="how-it-works-heading"
                className="font-display text-[20px] leading-[26px] md:text-[28px] md:leading-[34px] tracking-[-0.02em] font-bold text-light-on-surface"
              >
                Ako to funguje
              </h2>
              <p className="hidden md:block text-[15px] leading-[22px] text-light-on-surface-variant max-w-[54ch]">
                Celý postup od opisu práce až po dohodu s overeným majstrom v
                troch jednoduchých krokoch.
              </p>
            </div>

            <ol className="flex flex-col divide-y divide-divider border-y border-divider md:grid md:grid-cols-3 md:gap-6 md:divide-y-0 md:border-y-0">
              {steps.map(({ title, description, icon: Icon }) => (
                <li
                  key={title}
                  className="py-4 md:p-6 md:rounded-[12px] md:border md:border-divider md:bg-light-surface-container-low flex items-start md:flex-col gap-4"
                >
                  <div
                    className="w-10 h-10 md:w-11 md:h-11 rounded-[8px] bg-light-surface-container md:bg-light-surface border border-divider flex items-center justify-center shrink-0 text-light-on-surface"
                    aria-hidden="true"
                  >
                    <Icon />
                  </div>
                  <div className="flex flex-col gap-1 md:gap-1.5">
                    <h3 className="font-display text-[16px] md:text-[18px] leading-[22px] md:leading-[24px] tracking-[-0.01em] font-semibold text-light-on-surface">
                      {title}
                    </h3>
                    <p className="text-[13px] md:text-[14px] leading-[18px] md:leading-[21px] text-light-on-surface-variant text-pretty">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Section 2: Craft Categories */}
          <section
            aria-labelledby="categories-heading"
            className="flex flex-col gap-4 md:gap-6"
          >
            <div className="flex flex-col gap-1.5">
              <h2
                id="categories-heading"
                className="font-display text-[20px] leading-[26px] md:text-[28px] md:leading-[34px] tracking-[-0.02em] font-bold text-light-on-surface"
              >
                Oblasti remesiel
              </h2>
              <p className="hidden md:block text-[15px] leading-[22px] text-light-on-surface-variant max-w-[54ch]">
                Vyberte odbor a pokračujte rovno k zadaniu požiadavky pre
                majstrov vo vašom okolí.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 md:gap-4">
              {categories.map(({ label, slug, desc, icon: Icon }) => (
                <Link
                  key={slug}
                  href={`/registracia?role=homeowner&craft=${slug}`}
                  className="group flex items-center md:items-start gap-2.5 md:gap-3.5 p-4 md:p-5 rounded-[8px] md:rounded-[12px] bg-light-surface border border-divider transition-colors duration-150 hover:border-craft-amber hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                >
                  <span className="md:w-10 md:h-10 md:rounded-[8px] md:bg-[#FEF3C7] flex items-center justify-center shrink-0">
                    <Icon className="text-craft-amber" />
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[13px] md:text-[15px] leading-[18px] md:leading-[22px] font-medium md:font-semibold text-light-on-surface truncate">
                      {label}
                    </span>
                    <span className="hidden md:block text-[13px] leading-[18px] text-light-on-surface-variant">
                      {desc}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Section 3: Installable PWA Callout */}
          <PwaInstallCard />
        </div>
      </main>

      {/* Full Branded Footer (1 col mobile, 4 cols desktop) */}
      <SiteFooter />
    </div>
  );
}
