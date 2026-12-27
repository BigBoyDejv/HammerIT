"use client";

import { useEffect, useState } from "react";
import { AddToHomeIcon, InstallMobileIcon } from "./Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaInstallCard() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setStatusMessage("Majstruj bol pridaný na vašu plochu.");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) {
      setStatusMessage("Majstruj už používate ako aplikáciu.");
      return;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setStatusMessage(
        choice.outcome === "accepted"
          ? "Majstruj sa pridáva na vašu plochu."
          : "Inštaláciu môžete kedykoľvek spustiť znova.",
      );
      return;
    }

    setStatusMessage("V menu prehliadača zvoľte Zdieľať → Pridať na plochu.");
  }

  return (
    <section
      aria-labelledby="pwa-heading"
      className="relative rounded-[12px] bg-carbon-steel p-6 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-10 overflow-hidden"
    >
      <svg
        className="absolute top-0 right-0 w-24 h-24 md:w-44 md:h-44 pointer-events-none select-none"
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
      >
        <polygon
          points="36,0 96,0 96,60 72,84 36,48"
          className="text-charcoal"
          fill="currentColor"
        />
        <polygon
          points="64,0 96,0 96,32 80,48 64,32"
          className="text-craft-amber"
          fill="currentColor"
        />
      </svg>

      <div className="relative z-10 flex flex-col gap-2 md:gap-2.5 max-w-[540px]">
        <div className="flex items-center gap-2.5">
          <InstallMobileIcon className="text-craft-amber" />
          <h2
            id="pwa-heading"
            className="font-display text-[16px] leading-[22px] md:text-[22px] md:leading-[28px] tracking-[-0.015em] font-semibold md:font-bold text-light-surface"
          >
            Majstruj ako PWA v mobile
          </h2>
        </div>

        <p className="text-[13px] leading-[18px] md:text-[15px] md:leading-[22px] text-dark-on-surface-variant text-pretty">
          Pridajte si Majstruj na plochu a majte správy aj ponuky vždy po ruke,
          bez sťahovania z obchodu.
        </p>
      </div>

      <div className="relative z-10 flex flex-col gap-1.5 md:shrink-0">
        <button
          id="pwa-install-btn"
          type="button"
          onClick={handleInstallClick}
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 md:px-7 py-2 rounded-[8px] bg-craft-amber text-on-craft-amber text-[15px] leading-[20px] font-semibold transition-opacity duration-150 hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-surface cursor-pointer whitespace-nowrap"
        >
          <AddToHomeIcon />
          <span>Pridať na plochu</span>
        </button>
        {statusMessage && (
          <p
            role="status"
            aria-live="polite"
            className="text-[13px] leading-[18px] text-dark-on-surface-variant text-center md:text-right pt-1 max-w-[260px] md:max-w-[240px]"
          >
            {statusMessage}
          </p>
        )}
      </div>
    </section>
  );
}
