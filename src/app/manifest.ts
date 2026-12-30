import type { MetadataRoute } from "next";

/** Generates the Progressive Web App (PWA) web app manifest metadata. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Med Superhero",
    short_name: "MedSuperhero",
    description:
      "Manage your therapies, medication stock, expiration dates, and reorder alerts.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#0f766e",
    lang: "en",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
