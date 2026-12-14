import { Heart, Pause } from "lucide-react";
import type { HudSnapshot, PowerUpType } from "../model/types";
import { ENERGY_MAX, MAX_LIVES } from "../utils/constants";

export const POWER_UP_LABELS: Record<PowerUpType, string> = {
  TRIPLE: "Disparo triple",
  RAPID: "Disparo rápido",
  SHIELD: "Escudo",
  LIFE: "Vida extra",
};

interface Props {
  hud: HudSnapshot;
  onPause: () => void;
}

/** Marcador visible durante la partida: vidas, puntos, nivel, energía y mejoras (HU-10 T03). */
export function Hud({ hud, onPause }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col p-2 sm:p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
            <span data-testid="hud-score">
              <span className="text-muted-foreground">Puntos </span>
              <span className="tabular-nums text-primary">{hud.score}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Récord </span>
              <span className="tabular-nums">{hud.record}</span>
            </span>
            <span data-testid="hud-level">
              <span className="text-muted-foreground">Nivel </span>
              <span className="tabular-nums text-warning">{hud.level}</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="flex gap-0.5"
              role="img"
              aria-label={`Vidas: ${hud.lives}`}
              data-testid="hud-lives"
            >
              {Array.from({ length: MAX_LIVES }, (_, i) => (
                <Heart
                  key={i}
                  className={
                    i < hud.lives
                      ? "size-4 fill-accent text-accent"
                      : "size-4 text-muted-foreground/40"
                  }
                />
              ))}
            </div>
            <div
              className="h-2 w-24 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Energía"
              aria-valuemin={0}
              aria-valuemax={ENERGY_MAX}
              aria-valuenow={hud.energy}
            >
              <div
                className={
                  hud.energy >= ENERGY_MAX ? "h-full animate-pulse bg-warning" : "h-full bg-primary"
                }
                style={{ width: `${(hud.energy / ENERGY_MAX) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onPause}
          aria-label="Pausar"
          className="pointer-events-auto grid size-10 shrink-0 place-items-center rounded-md border border-border bg-background/70 text-foreground transition-colors hover:bg-muted"
        >
          <Pause className="size-5" />
        </button>
      </div>

      {hud.powerUps.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Mejoras activas">
          {hud.powerUps.map((p) => (
            <li
              key={p.type}
              className="rounded-full border border-primary/50 bg-background/70 px-2 py-0.5 text-xs font-semibold text-primary"
            >
              {POWER_UP_LABELS[p.type]} · {p.secs}s
            </li>
          ))}
        </ul>
      )}

      {hud.boss && (
        <div className="mt-2">
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span className="text-accent">{hud.boss.name}</span>
            <span className="text-muted-foreground">Fase {hud.boss.phase}</span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full border border-accent/60 bg-background/70"
            role="progressbar"
            aria-label="Vida del jefe"
            aria-valuemin={0}
            aria-valuemax={hud.boss.maxHp}
            aria-valuenow={hud.boss.hp}
          >
            <div
              className="h-full bg-accent transition-[width] duration-150"
              style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }}
            />
          </div>
        </div>
      )}

      {hud.banner && (
        <div className="flex flex-1 items-center justify-center">
          <p
            role="status"
            className="animate-pulse px-4 text-center font-display text-base leading-relaxed text-warning sm:text-xl"
          >
            {hud.banner}
          </p>
        </div>
      )}
    </div>
  );
}