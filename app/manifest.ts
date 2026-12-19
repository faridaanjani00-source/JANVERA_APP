import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JANVÉRA — Personal Finance Manager",
    short_name: "JANVÉRA",
    description: "Keuangan Terarah, Hidup Lebih Bermakna.",
    start_url: "/ringkasan",
    display: "standalone",
    background_color: "#fbf7f6",
    theme_color: "#6f1d2a",
    lang: "id",
    icons: [
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { src: "/janvera/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/janvera/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/janvera/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
