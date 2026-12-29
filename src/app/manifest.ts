import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "RE:BUILD",
    short_name: "RE:BUILD",
    description: "A personal environment for rebuilding knowledge, skills, curiosity and confidence.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#111110",
    theme_color: "#111110",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Review", url: "/review" },
      { name: "Random discovery", url: "/discover?random=1" },
    ],
  };
}
