import type { ReactNode } from "react";
import type { BulletSpeed, GameRecord, GameSettings, GameStats } from "../model/types";
import { ENEMY_SPECS } from "../controller/EnemyFactory";
import { Switch } from "@/components/ui/switch";

export function Panel({ title, children, onBack }: { title: string; children: ReactNode; onBack: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-background/85 p-4 sm:p-6">
      <h2 className="font-display text-base text-primary sm:text-lg">{title}</h2>
      <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1 text-sm leading-relaxed">{children}</div>
      <button type="button" className="arcade-btn mt-4" onClick={onBack}>
        Volver
      </button>
    </div>
  );
}

interface MenuProps {
  record: number;
  onPlay: () => void;
  onInstructions: () => void;
  onSettings: () => void;
  onRecords: () => void;
}

export function MenuScreen({ record, onPlay, onInstructions, onSettings, onRecords }: MenuProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 p-6 text-center">
      <div>
        <h1 className="font-display text-3xl leading-tight text-primary title-glow sm:text-4xl">
          GALAXIA
          <span className="text-accent"> X</span>
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          Defiende el sector. Cinco niveles, dos jefes, una sola nave.
        </p>
      </div>
      <nav className="flex w-full max-w-60 flex-col gap-3" aria-label="Menú principal">
        <button type="button" className="arcade-btn arcade-btn-primary" onClick={onPlay}>
          Jugar
        </button>
        <button type="button" className="arcade-btn" onClick={onInstructions}>
          Instrucciones
        </button>
        <button type="button" className="arcade-btn" onClick={onSettings}>
          Configuración
        </button>
        <button type="button" className="arcade-btn" onClick={onRecords}>
          Récords
        </button>
      </nav>
      <p className="text-sm text-muted-foreground">
        Récord: <span className="font-semibold tabular-nums text-warning">{record}</span>
      </p>
    </div>
  );
}

const ENEMY_INFO: { type: keyof typeof ENEMY_SPECS; name: string; text: string; swatch: string }[] = [
  { type: "BASIC", name: "Básico", text: "Baja en línea recta.", swatch: "bg-enemy-basic" },
  { type: "FAST", name: "Rápido", text: "Baja en diagonal y rebota en los bordes.", swatch: "bg-enemy-fast" },
  { type: "SWEEPER", name: "Patrullero", text: "Se mueve de lado a lado y dispara.", swatch: "bg-enemy-sweeper" },
  { type: "CHASER", name: "Perseguidor", text: "Ajusta su rumbo hacia tu nave.", swatch: "bg-enemy-chaser" },
  { type: "TANK", name: "Resistente", text: "Lento, pero aguanta varios impactos.", swatch: "bg-enemy-tank" },
];

export function InstructionsScreen({ onBack }: { onBack: () => void }) {
  return (
    <Panel title="Instrucciones" onBack={onBack}>
      <h3 className="font-semibold text-warning">Controles</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>Mover: arrastra el dedo o el ratón sobre el juego, o usa ← → (también A y D).</li>
        <li>Disparar: botón Disparar o barra espaciadora. Con el disparo automático no hace falta.</li>
        <li>Bomba: cuando la barra de energía se llena, pulsa Bomba o la tecla E.</li>
        <li>Pausa: botón de pausa, tecla P o Esc.</li>
      </ul>

      <h3 className="mt-4 font-semibold text-warning">Enemigos</h3>
      <ul className="mt-1 space-y-1.5">
        {ENEMY_INFO.map((e) => (
          <li key={e.type} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2">
            <span className={`mt-1.5 size-3 shrink-0 rounded-sm ${e.swatch}`} aria-hidden />
            <span>
              <span className="font-semibold">{e.name}</span> — {e.text}{" "}
              <span className="text-muted-foreground">
                {ENEMY_SPECS[e.type].hp} {ENEMY_SPECS[e.type].hp === 1 ? "impacto" : "impactos"} ·{" "}
                {ENEMY_SPECS[e.type].points} pts
              </span>
            </span>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 font-semibold text-warning">Mejoras</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>T — Disparo triple durante 10 segundos.</li>
        <li>R — Disparo rápido durante 10 segundos.</li>
        <li>E — Escudo: absorbe un impacto.</li>
        <li>+ — Una vida extra (máximo 5).</li>
      </ul>

      <h3 className="mt-4 font-semibold text-warning">Jefes</h3>
      <p className="mt-1">
        Aparecen al terminar los niveles 3 y 5. Cambian de ataque según la vida que les queda, y su
        núcleo amarillo recibe daño doble. Vence al último para ganar.
      </p>
    </Panel>
  );
}

const SPEED_OPTIONS: { value: BulletSpeed; label: string }[] = [
  { value: "slow", label: "Lenta" },
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Rápida" },
];

interface SettingsProps {
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onBack: () => void;
}

export function SettingsScreen({ settings, onChange, onBack }: SettingsProps) {
  const toggles: { key: "music" | "sfx" | "autoFire"; label: string }[] = [
    { key: "music", label: "Música" },
    { key: "sfx", label: "Efectos de sonido" },
    { key: "autoFire", label: "Disparo automático" },
  ];
  return (
    <Panel title="Configuración" onBack={onBack}>
      <ul className="space-y-4">
        {toggles.map((t) => (
          <li key={t.key} className="flex items-center justify-between gap-4">
            <label htmlFor={`setting-${t.key}`} className="text-base">
              {t.label}
            </label>
            <Switch
              id={`setting-${t.key}`}
              checked={settings[t.key]}
              onCheckedChange={(checked) => onChange({ ...settings, [t.key]: checked })}
            />
          </li>
        ))}
      </ul>
      <fieldset className="mt-6">
        <legend className="text-base">Velocidad de los proyectiles</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SPEED_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={settings.bulletSpeed === option.value}
              className={`arcade-btn ${settings.bulletSpeed === option.value ? "arcade-btn-primary" : ""}`}
              onClick={() => onChange({ ...settings, bulletSpeed: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>
    </Panel>
  );
}

export function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

interface RecordsProps {
  ranking: GameRecord[];
  stats: GameStats;
  onBack: () => void;
}

export function RecordsScreen({ ranking, stats, onBack }: RecordsProps) {
  return (
    <Panel title="Récords" onBack={onBack}>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          { label: "Partidas", value: stats.gamesPlayed },
          { label: "Mejor puntuación", value: stats.bestScore },
          { label: "Nivel máximo", value: stats.maxLevel },
        ].map((item) => (
          <div key={item.label} className="rounded-md border border-border bg-card p-2">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="text-lg font-semibold tabular-nums text-primary">{item.value}</dd>
          </div>
        ))}
      </dl>

      {ranking.length === 0 ? (
        <p className="mt-6 text-center text-muted-foreground">
          Todavía no hay partidas guardadas. Juega una para aparecer aquí.
        </p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <caption className="sr-only">Mejores puntuaciones, de mayor a menor</caption>
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">#</th>
              <th className="py-1 font-medium">Puntos</th>
              <th className="py-1 font-medium">Nivel</th>
              <th className="py-1 font-medium">Bajas</th>
              <th className="py-1 font-medium">Tiempo</th>
              <th className="py-1 font-medium">Fecha</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {ranking.map((record, index) => (
              <tr key={`${record.date}-${index}`} className="border-t border-border">
                <td className="py-1.5 text-muted-foreground">{index + 1}</td>
                <td className="py-1.5 font-semibold text-warning">{record.score}</td>
                <td className="py-1.5">{record.level}</td>
                <td className="py-1.5">{record.enemiesKilled}</td>
                <td className="py-1.5">{formatDuration(record.durationSec)}</td>
                <td className="py-1.5 text-muted-foreground">
                  {new Date(record.date).toLocaleDateString("es")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}