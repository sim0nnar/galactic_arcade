import { GameStatus, type HudSnapshot } from "../model/types";
import { formatDuration } from "./screens";

interface PauseProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function PauseOverlay({ onResume, onRestart, onMenu }: PauseProps) {
  return (
    <div
      role="dialog"
      aria-label="Juego en pausa"
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-background/80 p-6 text-center"
    >
      <h2 className="font-display text-2xl text-primary">PAUSA</h2>
      <div className="flex w-full max-w-60 flex-col gap-3">
        <button type="button" className="arcade-btn arcade-btn-primary" onClick={onResume}>
          Reanudar
        </button>
        <button type="button" className="arcade-btn" onClick={onRestart}>
          Reiniciar
        </button>
        <button type="button" className="arcade-btn" onClick={onMenu}>
          Menú principal
        </button>
      </div>
    </div>
  );
}

interface EndProps {
  hud: HudSnapshot;
  isNewRecord: boolean;
  onRestart: () => void;
  onMenu: () => void;
}

/** Pantalla final de derrota o de victoria (HU-04 T08, T09). */
export function EndOverlay({ hud, isNewRecord, onRestart, onMenu }: EndProps) {
  const victory = hud.status === GameStatus.VICTORY;
  return (
    <div
      role="dialog"
      aria-label={victory ? "Victoria" : "Fin de la partida"}
      className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-background/85 p-6 text-center"
    >
      <h2 className={`font-display text-2xl leading-snug ${victory ? "text-warning" : "text-accent"}`}>
        {victory ? "¡VICTORIA!" : "GAME OVER"}
      </h2>
      <p className="text-base text-muted-foreground">
        {victory ? "Derrotaste al Emperador Vorax. El sector está a salvo." : "Tu nave fue destruida."}
      </p>
      {isNewRecord && (
        <p className="rounded-full border border-warning px-3 py-1 text-sm font-semibold text-warning">
          ¡Nuevo récord!
        </p>
      )}
      <dl className="grid w-full max-w-64 grid-cols-2 gap-x-4 gap-y-1.5 text-left text-base">
        <dt className="text-muted-foreground">Puntuación</dt>
        <dd className="text-right font-semibold tabular-nums text-primary" data-testid="final-score">
          {hud.score}
        </dd>
        <dt className="text-muted-foreground">Récord</dt>
        <dd className="text-right font-semibold tabular-nums">{hud.record}</dd>
        <dt className="text-muted-foreground">Nivel</dt>
        <dd className="text-right font-semibold tabular-nums">{hud.level}</dd>
        <dt className="text-muted-foreground">Enemigos</dt>
        <dd className="text-right font-semibold tabular-nums">{hud.enemiesKilled}</dd>
        <dt className="text-muted-foreground">Tiempo</dt>
        <dd className="text-right font-semibold tabular-nums">{formatDuration(hud.durationSec)}</dd>
      </dl>
      <div className="flex w-full max-w-60 flex-col gap-3">
        <button type="button" className="arcade-btn arcade-btn-primary" onClick={onRestart}>
          Jugar de nuevo
        </button>
        <button type="button" className="arcade-btn" onClick={onMenu}>
          Menú principal
        </button>
      </div>
    </div>
  );
}