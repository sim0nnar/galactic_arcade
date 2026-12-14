import { createFileRoute } from "@tanstack/react-router";
import { GameScreen } from "@/game/ui/GameScreen";

const TITLE = "Galaxia X — Juego de naves arcade";
const DESCRIPTION =
  "Juego de naves estilo Galaga: cinco niveles, enemigos con distintos comportamientos, mejoras, jefes finales y tabla de récords.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <GameScreen />;
}