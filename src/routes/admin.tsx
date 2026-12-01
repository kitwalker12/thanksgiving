import { createFileRoute } from "@tanstack/react-router";
import { HostConsole } from "@/components/potluck/host-console";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Host console — Friendsgiving Potluck" },
      { name: "description", content: "Set the potluck title, time and place, and manage the dish list." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Host console — Friendsgiving Potluck" },
      { property: "og:description", content: "Set the potluck title, time and place, and manage the dish list." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HostConsole,
});
