"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ExternalLinkIcon,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  MajstrujMark,
  MapPinIcon,
  PhoneIcon,
  SendIcon,
} from "./Icons";

const serviceLinks = [
  { label: "Inštalatéri", href: "/registracia?role=homeowner&craft=vodar" },
  { label: "Elektrikári", href: "/registracia?role=homeowner&craft=elektrikar" },
  { label: "Maliari", href: "/registracia?role=homeowner&craft=maliar" },
  { label: "Stolári", href: "/registracia?role=homeowner&craft=stolar" },
  { label: "Murári", href: "/registracia?role=homeowner&craft=murar" },
];

export default function SiteFooter() {
  const [email, setEmail] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function handleSubscribe(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFeedback({
        type: "error",
        text: "Zadajte prosím platnú e-mailovú adresu.",
      });
      return;
    }

    setEmail("");
    setFeedback({
      type: "success",
      text: "Ďakujeme, váš e-mail bol zapísaný.",
    });
  }

  return (
    <footer className="bg-light-surface-container-low border-t border-divider">
      <div className="w-full max-w-6xl mx-auto px-6 md:px-10 lg:px-12 pt-8 md:pt-12 pb-6 md:pb-8 flex flex-col gap-8 md:gap-10">
        {/* 1 col mobile -> 2 col tablet -> 4 col desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.85fr_0.85fr_1.15fr] gap-8 lg:gap-10">
          {/* Column 1: Brand block */}
          <div className="flex flex-col gap-4 max-w-[320px]">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 w-fit rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
            >
              <div className="w-9 h-9 rounded-[8px] bg-carbon-steel border border-dark-outline flex items-center justify-center shrink-0">
                <MajstrujMark />
              </div>
              <span className="font-display text-[20px] leading-[26px] font-bold text-light-on-surface tracking-[-0.015em]">
                Majstruj<span className="text-craft-amber">.</span>
              </span>
            </Link>

            <p className="text-[13px] md:text-[14px] leading-[20px] text-light-on-surface-variant text-pretty">
              Slovenská sieť overených remeselníkov. Premeníme vaše plány na
              realitu s dôrazom na kvalitu a spoľahlivosť.
            </p>

            <div className="flex items-center gap-2 pt-0.5">
              <a
                href="#facebook"
                aria-label="Majstruj na Facebooku"
                className="w-9 h-9 rounded-[8px] bg-light-surface border border-divider flex items-center justify-center text-light-on-surface-variant hover:border-craft-amber hover:text-craft-amber transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
              >
                <FacebookIcon />
              </a>
              <a
                href="#instagram"
                aria-label="Majstruj na Instagrame"
                className="w-9 h-9 rounded-[8px] bg-light-surface border border-divider flex items-center justify-center text-light-on-surface-variant hover:border-craft-amber hover:text-craft-amber transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
              >
                <InstagramIcon />
              </a>
              <a
                href="#linkedin"
                aria-label="Majstruj na LinkedIne"
                className="w-9 h-9 rounded-[8px] bg-light-surface border border-divider flex items-center justify-center text-light-on-surface-variant hover:border-craft-amber hover:text-craft-amber transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
              >
                <LinkedInIcon />
              </a>
            </div>
          </div>

          {/* Mobile/Tablet grouped 2 columns; on lg they become columns 2 and 3 via contents */}
          <div className="grid grid-cols-2 gap-6 lg:contents">
            {/* Column 2: Služby */}
            <div className="flex flex-col gap-3.5">
              <h3 className="font-display text-[12px] leading-[16px] font-semibold tracking-[0.04em] uppercase text-light-on-surface-variant">
                Služby
              </h3>
              <ul className="flex flex-col gap-2.5 text-[13px] md:text-[14px] leading-[20px]">
                {serviceLinks.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="font-medium text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Spoločnosť */}
            <div className="flex flex-col gap-3.5">
              <h3 className="font-display text-[12px] leading-[16px] font-semibold tracking-[0.04em] uppercase text-light-on-surface-variant">
                Spoločnosť
              </h3>
              <ul className="flex flex-col gap-2.5 text-[13px] md:text-[14px] leading-[20px]">
                <li>
                  <Link
                    href="/#how-it-works-heading"
                    className="font-medium text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                  >
                    Ako to funguje
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#categories-heading"
                    className="font-medium text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                  >
                    Oblasti remesiel
                  </Link>
                </li>
                <li>
                  <Link
                    href="/prihlasenie"
                    className="font-medium text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                  >
                    Prihlásiť sa
                  </Link>
                </li>
                <li>
                  <Link
                    href="/registracia?role=craftsman"
                    className="inline-flex items-center gap-1 font-semibold text-craft-amber hover:opacity-80 transition-opacity duration-150"
                  >
                    <span>Pre remeselníkov</span>
                    <ExternalLinkIcon />
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 4: Kontakt + Newsletter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6 lg:gap-5 items-start">
            <div className="flex flex-col gap-3.5">
              <h3 className="font-display text-[12px] leading-[16px] font-semibold tracking-[0.04em] uppercase text-light-on-surface-variant">
                Kontakt
              </h3>
              <div className="flex flex-col gap-2.5 text-[13px] md:text-[14px] leading-[20px]">
                <a
                  href="mailto:info@majstruj.app"
                  className="inline-flex items-center gap-3 text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                >
                  <span className="w-8 h-8 rounded-full bg-[#FEF3C7] text-craft-amber flex items-center justify-center shrink-0">
                    <MailIcon />
                  </span>
                  <span className="font-medium">info@majstruj.app</span>
                </a>

                <a
                  href="tel:+421900123456"
                  className="inline-flex items-center gap-3 text-light-on-surface hover:text-craft-amber transition-colors duration-150"
                >
                  <span className="w-8 h-8 rounded-full bg-[#FEF3C7] text-craft-amber flex items-center justify-center shrink-0">
                    <PhoneIcon />
                  </span>
                  <span className="font-medium tabular-nums">
                    +421 900 123 456
                  </span>
                </a>

                <div className="inline-flex items-center gap-3 text-light-on-surface">
                  <span className="w-8 h-8 rounded-full bg-[#FEF3C7] text-craft-amber flex items-center justify-center shrink-0">
                    <MapPinIcon />
                  </span>
                  <span className="font-medium">Slovenská republika</span>
                </div>
              </div>
            </div>

            <div className="rounded-[12px] bg-light-surface border border-divider p-4 flex flex-col gap-2.5">
              <h3 className="font-display text-[12px] leading-[16px] font-semibold tracking-[0.04em] uppercase text-light-on-surface">
                Newsletter
              </h3>
              <form
                onSubmit={handleSubscribe}
                className="relative flex items-center"
                noValidate
              >
                <input
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Váš e-mail"
                  aria-label="Váš e-mail pre newsletter"
                  className="w-full min-h-[44px] pl-4 pr-12 rounded-full bg-light-surface-container border border-divider text-[13px] leading-[18px] text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-outline-strong focus:ring-1 focus:ring-light-outline-strong transition-colors duration-150"
                />
                <button
                  type="submit"
                  aria-label="Odoslať e-mail na newsletter"
                  className="absolute right-1 w-9 h-9 rounded-full bg-craft-amber text-on-craft-amber flex items-center justify-center hover:opacity-90 active:scale-95 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-carbon-steel"
                >
                  <SendIcon />
                </button>
              </form>
              {feedback && (
                <p
                  role={feedback.type === "error" ? "alert" : "status"}
                  aria-live="polite"
                  className={
                    feedback.type === "error"
                      ? "text-[12px] leading-[16px] text-light-error"
                      : "text-[12px] leading-[16px] text-[#065F46]"
                  }
                >
                  {feedback.text}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom legal bar */}
        <div className="pt-5 border-t border-divider flex flex-wrap items-center justify-between gap-3 text-[12px] leading-[16px] text-light-on-surface-variant">
          <span>© 2026 Majstruj</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link
              href="/podmienky"
              className="hover:text-light-on-surface hover:underline underline-offset-4"
            >
              Podmienky
            </Link>
            <Link
              href="/ochrana-osobnych-udajov"
              className="hover:text-light-on-surface hover:underline underline-offset-4"
            >
              Súkromie
            </Link>
            <Link
              href="/ochrana-osobnych-udajov"
              className="hover:text-light-on-surface hover:underline underline-offset-4"
            >
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
