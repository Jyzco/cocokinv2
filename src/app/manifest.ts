import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CocokIn",
    short_name: "CocokIn",
    description: "Cari tempat yang cocok berdasarkan budget, jarak, aktivitas, dan suasana.",
    start_url: "/",
    display: "standalone",
    background_color: "#121214",
    theme_color: "#121214",
    orientation: "portrait",
    icons: [
      { src: "/icons/logo.webp", sizes: "any", type: "image/webp", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
