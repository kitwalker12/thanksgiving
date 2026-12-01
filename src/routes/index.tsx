import { createFileRoute } from "@tanstack/react-router";
import { Board } from "@/components/potluck/board";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Friendsgiving Potluck — Claim a dish" },
      { name: "description", content: "See when and where the Friendsgiving potluck is, and claim a dish to bring." },
      { property: "og:title", content: "Friendsgiving Potluck — Claim a dish" },
      { property: "og:description", content: "See when and where the Friendsgiving potluck is, and claim a dish to bring." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Board,
});
