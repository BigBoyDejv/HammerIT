import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftIcon, MajstrujMark } from "../components/Icons";

export const metadata: Metadata = {
  title: "Všeobecné obchodné podmienky & EULA",
  description:
    "Všeobecné obchodné podmienky a licenčné dojednania používateľov platformy Majstruj.",
};

export default function PodmienkyPage() {
  return (
    <div className="min-h-dvh bg-carbon-steel flex flex-col">
      <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col bg-light-surface sm:my-6 sm:rounded-[12px] sm:border sm:border-dark-outline sm:overflow-hidden sm:shadow-2xl">
        {/* Architectural Header */}
        <header className="relative bg-carbon-steel pt-6 pb-6 px-6 sm:px-8 flex flex-col gap-6 overflow-hidden">
          <svg
            className="absolute top-0 right-0 w-[260px] h-[250px] pointer-events-none select-none"
            viewBox="0 0 260 250"
            fill="none"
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

          <div className="relative z-10 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-light-surface hover:text-craft-amber transition-colors duration-150"
            >
              <ArrowLeftIcon />
              <span>Späť na úvod</span>
            </Link>

            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-[6px] bg-charcoal border border-dark-outline flex items-center justify-center">
                <MajstrujMark className="w-4 h-4" />
              </div>
              <span className="font-display text-[18px] font-bold text-light-surface tracking-[-0.015em]">
                Majstruj<span className="text-craft-amber">.</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 flex flex-col gap-2 max-w-[540px]">
            <h1 className="font-display text-[28px] sm:text-[32px] leading-[1.15] tracking-[-0.02em] font-bold text-light-surface text-balance">
              Všeobecné obchodné podmienky &amp; EULA
            </h1>
            <p className="text-[14px] leading-[20px] text-dark-on-surface-variant">
              Podmienky používania sprostredkovateľskej platformy Majstruj pre
              zákazníkov a remeselníkov. Posledná aktualizácia: 24. august 2026.
            </p>
          </div>
        </header>

        {/* Diagonal Cut */}
        <div className="w-full bg-carbon-steel leading-none -mb-px" aria-hidden="true">
          <svg
            className="w-full h-7 block text-light-surface"
            viewBox="0 0 390 28"
            preserveAspectRatio="none"
          >
            <polygon points="0,28 390,0 390,28" fill="currentColor" />
          </svg>
        </div>

        {/* Content */}
        <main className="flex-1 bg-light-surface px-6 sm:px-8 pt-6 pb-10 flex flex-col gap-6 text-[14px] sm:text-[15px] leading-[1.6] text-light-on-surface-variant">
          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              1. Úvodné ustanovenia a definície
            </h2>
            <p>
              Tieto Všeobecné obchodné podmienky a Licenčné dojednanie pre
              koncového používateľa (EULA) upravujú vzťahy medzi
              prevádzkovateľom platformy (ďalej len &quot;Prevádzkovateľ&quot;)
              a používateľmi služby (ďalej len &quot;Používateľ&quot;).
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-2">
              <li>
                <strong className="text-light-on-surface">Klient:</strong>{" "}
                Fyzická alebo právnická osoba, ktorá zadáva zákazku a dopytuje
                služby remeselníka.
              </li>
              <li>
                <strong className="text-light-on-surface">
                  Remeselník / Pracovník:
                </strong>{" "}
                Fyzická osoba s príslušným oprávnením alebo právnická osoba
                zhotovujúca zadania a vykonávajúca požadované práce.
              </li>
              <li>
                <strong className="text-light-on-surface">Platforma:</strong>{" "}
                Webová a mobilná aplikácia sprostredkujúca kontakt a dohodu
                medzi Klientom a Remeselníkom.
              </li>
            </ul>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              2. Registrácia a používateľský účet
            </h2>
            <p>
              Pre plné využívanie služieb platformy je potrebná registrácia.
              Používateľ sa zaväzuje uvádzať pravdivé, úplné a aktuálne údaje.
            </p>
            <p>
              Používateľ je povinný chrániť svoje prihlasovacie údaje pred
              zneužitím tretími osobami. Prevádzkovateľ nenesie zodpovednosť za
              škody spôsobené neoprávneným prístupom v dôsledku nedbanlivosti
              Používateľa.
            </p>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              3. Práva a povinnosti strán
            </h2>
            <div className="flex flex-col gap-2">
              <h3 className="font-display text-[16px] font-semibold text-light-on-surface">
                3.1 Povinnosti Klienta
              </h3>
              <p>
                Klient sa zaväzuje poskytnúť presné informácie o požadovaných
                prácach, zabezpečiť súčinnosť pri realizácii zákazky a včas
                uhradiť dohodnutú odmenu.
              </p>

              <h3 className="font-display text-[16px] font-semibold text-light-on-surface pt-2">
                3.2 Povinnosti Remeselníka
              </h3>
              <p>
                Remeselník vykonáva zákazku na vlastnú zodpovednosť, odborne a v
                dohodnutom termíne. Zaväzuje sa dodržiavať všetky platné právne
                a bezpečnostné predpisy.
              </p>
            </div>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              4. Zodpovednosť a záruky
            </h2>
            <p>
              Prevádzkovateľ pôsobí ako sprostredkovateľ. Zmluva o dielo alebo
              vykonaní práce vzniká priamo medzi Klientom a Remeselníkom.
            </p>
            <p>
              Prevádzkovateľ neodpovedá za kvalitu, včasnosť ani škody vzniknuté
              pri realizácii zákazky jednotlivými Remeselníkmi, pokiaľ nebolo
              výslovne dohodnuté inak.
            </p>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              5. Licenčné dojednanie (EULA)
            </h2>
            <p>
              Prevádzkovateľ udeľuje Používateľovi nevýhradnú, neprevoditeľnú a
              obmedzenú licenciu na používanie aplikácie výhradne na účely
              vyžadovania alebo ponúkania služieb v súlade s týmito podmienkami.
            </p>
            <p>
              Je prísne zakázané spätne analyzovať, kopírovať, upravovať alebo
              šíriť zdrojový kód a prvky aplikácie bez písomného súhlasu
              Prevádzkovateľa.
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              6. Záverečné ustanovenia
            </h2>
            <p>
              Prevádzkovateľ si vyhradzuje právo tieto podmienky kedykoľvek
              aktualizovať. O zmenách budú používatelia informovaní
              prostredníctvom aplikácie.
            </p>
          </section>

          <footer className="mt-4 pt-5 border-t border-divider flex flex-wrap items-center justify-between gap-3 text-[12px] leading-[16px] text-light-on-surface-variant">
            <span>
              V prípade otázok nás kontaktujte na podpora@majstruj.app
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/ochrana-osobnych-udajov"
                className="text-light-on-surface hover:text-craft-amber hover:underline underline-offset-4"
              >
                GDPR
              </Link>
              <span>© 2026 Majstruj</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
