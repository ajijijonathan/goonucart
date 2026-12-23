import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "goonucart — Campus Marketplace",
    short_name: "goonucart",
    description:
      "Buy, sell, and post Goonu Requests on your university campus. Built for UNIJOS & beyond.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#1d6ff2",
    orientation: "portrait",
    categories: ["shopping", "social"],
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
    shortcuts: [
      {
        name: "Post Listing",
        short_name: "Sell",
        url: "/listings/new",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Goonu Requests",
        short_name: "Requests",
        url: "/requests",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
