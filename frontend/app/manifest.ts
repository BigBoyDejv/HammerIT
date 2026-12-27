import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Majstruj",
    short_name: "Majstruj",
    description: "Overení remeselníci pre váš domov",
    start_url: "/prihlasenie?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#141619",
    theme_color: "#141619",
    lang: "sk",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
