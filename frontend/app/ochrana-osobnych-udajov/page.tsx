import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftIcon, MajstrujMark } from "../components/Icons";

export const metadata: Metadata = {
  title: "Ochrana osobných údajov (GDPR)",
  description:
    "Zásady spracúvania a ochrany osobných údajov používateľov platformy Majstruj.",
};

export default function OchranaOsobnychUdajovPage() {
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
              Zásady ochrany osobných údajov (GDPR)
            </h1>
            <p className="text-[14px] leading-[20px] text-dark-on-surface-variant">
              Informácie o tom, ako získavame, spracúvame a chránime vaše osobné
              údaje. Posledná aktualizácia: 24. august 2026.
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
              1. Prevádzkovateľ osobných údajov
            </h2>
            <p>
              Prevádzkovateľom vašich osobných údajov podľa nariadenia
              Európskeho parlamentu a Rady (EÚ) 2016/679 (GDPR) a zákona č.
              18/2018 Z. z. o ochrane osobných údajov je spoločnosť
              prevádzkujúca túto platformu.
            </p>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              2. Rozsah spracúvaných údajov
            </h2>
            <p>
              Spracúvame výhradne údaje potrebné pre poskytovanie služieb
              sprostredkovania zákaziek:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-2">
              <li>
                <strong className="text-light-on-surface">
                  Identifikačné údaje:
                </strong>{" "}
                Meno, priezvisko, používateľská rola (Klient / Remeselník).
              </li>
              <li>
                <strong className="text-light-on-surface">
                  Kontaktné údaje:
                </strong>{" "}
                E-mailová adresa, telefónne číslo.
              </li>
              <li>
                <strong className="text-light-on-surface">
                  Údaje o zákazkách:
                </strong>{" "}
                Názov zákazky, popis požadovaných prác, cenové ponuky a stav
                realizácie.
              </li>
              <li>
                <strong className="text-light-on-surface">
                  Technické údaje:
                </strong>{" "}
                IP adresa, súbory cookies a dáta o používaní aplikácie.
              </li>
            </ul>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              3. Účel a právny základ spracúvania
            </h2>
            <p>
              Osobné údaje spracúvame na základe nasledovných právnych titulov:
            </p>
            <ul className="list-disc pl-5 flex flex-col gap-2">
              <li>
                <strong className="text-light-on-surface">
                  Plnenie zmluvy:
                </strong>{" "}
                Zriadenie registračného účtu, zverejnenie zákaziek a spájanie
                Klientov s Remeselníkmi.
              </li>
              <li>
                <strong className="text-light-on-surface">
                  Oprávnený záujem:
                </strong>{" "}
                Zlepšovanie služieb, bezpečnosť platformy a riešenie prípadných
                sporov.
              </li>
              <li>
                <strong className="text-light-on-surface">Súhlas:</strong>{" "}
                Zasielanie marketingových oznámení a voliteľných informácií.
              </li>
            </ul>
          </section>

          <section className="pb-6 border-b border-divider flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              4. Doba uchovávania údajov
            </h2>
            <p>
              Osobné údaje uchovávame po dobu trvania registračného účtu a
              následne po dobu vyžadovanú príslušnými právnymi predpismi (napr.
              účtovné a daňové predpisy).
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface">
              5. Vaše práva podľa GDPR
            </h2>
            <p>Ako dotknutá osoba máte nasledujúce práva:</p>
            <ul className="list-disc pl-5 flex flex-col gap-2">
              <li>Právo na prístup k vašim osobným údajom</li>
              <li>Právo na opravu nesprávnych alebo neaktuálnych údajov</li>
              <li>Právo na výmaz (právo &quot;na zabudnutie&quot;)</li>
              <li>Právo na obmedzenie spracúvania a prenosnosť údajov</li>
              <li>Právo namietať proti spracúvaniu</li>
              <li>Právo podať sťažnosť na Úrad na ochranu osobných údajov SR</li>
            </ul>
          </section>

          <footer className="mt-4 pt-5 border-t border-divider flex flex-wrap items-center justify-between gap-3 text-[12px] leading-[16px] text-light-on-surface-variant">
            <span>
              Uplatnenie práv: gdpr@majstruj.app
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/podmienky"
                className="text-light-on-surface hover:text-craft-amber hover:underline underline-offset-4"
              >
                Podmienky
              </Link>
              <span>© 2026 Majstruj</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
