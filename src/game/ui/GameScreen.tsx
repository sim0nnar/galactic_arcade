import { useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Zap } from "lucide-react";
import { AudioManager } from "../audio/AudioManager";
import { GameManager } from "../GameManager";
import {
  GameStatus,
  type GameRecord,
  type GameSettings,
  type GameStats,
  type HudSnapshot,
} from "../model/types";
import { RecordStore } from "../storage/RecordStore";
import { DEFAULT_SETTINGS, ENERGY_MAX } from "../utils/constants";
import { GameCanvas, type GameCanvasHandle } from "./GameCanvas";
import { Hud } from "./Hud";
import { EndOverlay, PauseOverlay } from "./overlays";
import { InstructionsScreen, MenuScreen, RecordsScreen, SettingsScreen } from "./screens";

type MenuView = "menu" | "instructions" | "settings" | "records";

/**
 * Pantalla del juego: conecta el GameManager con el lienzo, el marcador,
 * los menús, el sonido y el guardado. No contiene reglas de la partida.
 */
export function GameScreen() {
  const [manager] = useState(() => new GameManager());
  const [audio] = useState(() => new AudioManager());
  const storeRef = useRef<RecordStore | null>(null);
  const canvasRef = useRef<GameCanvasHandle>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => manager.getHud());
  const [view, setView] = useState<MenuView>("menu");
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [ranking, setRanking] = useState<GameRecord[]>([]);
  const [stats, setStats] = useState<GameStats>({ gamesPlayed: 0, bestScore: 0, maxLevel: 0 });
  const [recordAtStart, setRecordAtStart] = useState(0);

  const refreshRecords = useCallback(() => {
    const store = storeRef.current;
    if (!store) return;
    setRanking(store.getRanking());
    setStats(store.getStats());
  }, []);

  // Carga lo guardado en el dispositivo al abrir el juego.
  useEffect(() => {
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      storage = null;
    }
    const store = new RecordStore(storage);
    storeRef.current = store;
    setSettings(store.loadSettings());
    manager.setRecord(store.getStats().bestScore);
    refreshRecords();
  }, [manager, refreshRecords]);

  // Aplica la configuración a la lógica y al sonido.
  useEffect(() => {
    manager.settings = settings;
    audio.sfxEnabled = settings.sfx;
    audio.musicEnabled = settings.music;
  }, [manager, audio, settings]);

  useEffect(() => {
    if (hud.status === GameStatus.PLAYING && settings.music) audio.startMusic();
    else audio.stopMusic();
  }, [audio, hud.status, settings.music]);

  useEffect(() => () => audio.dispose(), [audio]);

  // Eventos de la partida: sonido y guardado del resultado al terminar.
  useEffect(() => {
    manager.onEvent = (event) => {
      audio.play(event);
      if (event === "gameOver" || event === "victory") {
        storeRef.current?.saveRecord(manager.buildRecord());
        refreshRecords();
      }
    };
    return () => {
      manager.onEvent = null;
    };
  }, [manager, audio, refreshRecords]);

  // Bucle principal: actualiza la lógica, dibuja y refresca el marcador solo si cambió.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let lastKey = "";
    const loop = (now: number) => {
      manager.update(now - last);
      last = now;
      canvasRef.current?.draw(now);
      const next = manager.getHud();
      const key = JSON.stringify(next);
      if (key !== lastKey) {
        lastKey = key;
        setHud(next);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [manager]);

  const startGame = useCallback(() => {
    audio.unlock();
    setRecordAtStart(manager.state.score.record);
    manager.start();
  }, [audio, manager]);

  const goToMenu = useCallback(() => {
    manager.toMenu();
    setView("menu");
  }, [manager]);

  const togglePause = useCallback(() => {
    if (manager.state.status === GameStatus.PLAYING) manager.pause();
    else manager.resume();
  }, [manager]);

  // Teclado.
  useEffect(() => {
    const held = new Set<string>();
    const syncDirection = () => {
      const left = held.has("ArrowLeft") || held.has("KeyA");
      const right = held.has("ArrowRight") || held.has("KeyD");
      manager.input.moveDir = left === right ? 0 : left ? -1 : 1;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (manager.state.status === GameStatus.MENU) return;
      held.add(event.code);
      syncDirection();
      if (event.code === "Space") {
        event.preventDefault();
        manager.input.firing = true;
      }
      if (event.code === "KeyE") manager.useSpecial();
      if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) togglePause();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      held.delete(event.code);
      syncDirection();
      if (event.code === "Space") manager.input.firing = false;
    };
    const onBlur = () => {
      held.clear();
      syncDirection();
      manager.input.firing = false;
      manager.pause();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [manager, togglePause]);

  const updateSettings = (next: GameSettings) => {
    setSettings(next);
    storeRef.current?.saveSettings(next);
  };

  const inGame = hud.status !== GameStatus.MENU;
  const playing = hud.status === GameStatus.PLAYING;
  const ended = hud.status === GameStatus.GAME_OVER || hud.status === GameStatus.VICTORY;
  const energyFull = hud.energy >= ENERGY_MAX;

  return (
    <main className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-background">
      <div className="flex w-fit flex-col">
        <div className="game-frame relative overflow-hidden border border-border bg-card shadow-glow sm:rounded-lg">
          <GameCanvas manager={manager} ref={canvasRef} />

          {!inGame && view === "menu" && (
            <MenuScreen
              record={Math.max(hud.record, stats.bestScore)}
              onPlay={startGame}
              onInstructions={() => setView("instructions")}
              onSettings={() => setView("settings")}
              onRecords={() => setView("records")}
            />
          )}
          {!inGame && view === "instructions" && <InstructionsScreen onBack={() => setView("menu")} />}
          {!inGame && view === "settings" && (
            <SettingsScreen settings={settings} onChange={updateSettings} onBack={() => setView("menu")} />
          )}
          {!inGame && view === "records" && (
            <RecordsScreen ranking={ranking} stats={stats} onBack={() => setView("menu")} />
          )}

          {inGame && !ended && <Hud hud={hud} onPause={() => manager.pause()} />}
          {hud.status === GameStatus.PAUSED && (
            <PauseOverlay onResume={() => manager.resume()} onRestart={startGame} onMenu={goToMenu} />
          )}
          {ended && (
            <EndOverlay
              hud={hud}
              isNewRecord={hud.score > 0 && hud.score > recordAtStart}
              onRestart={startGame}
              onMenu={goToMenu}
            />
          )}
        </div>

        <div className="grid h-20 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3">
          <button
            type="button"
            disabled={!playing || !energyFull}
            onClick={() => manager.useSpecial()}
            className={`control-btn ${playing && energyFull ? "control-btn-ready" : ""}`}
          >
            <Zap className="size-5" aria-hidden />
            Bomba
          </button>
          <p className="min-w-0 text-center text-xs text-muted-foreground">
            {inGame ? "Arrastra para mover la nave" : "Flechas o arrastre para mover · Espacio dispara"}
          </p>
          <button
            type="button"
            disabled={!playing}
            className="control-btn control-btn-fire"
            onPointerDown={() => {
              manager.input.firing = true;
            }}
            onPointerUp={() => {
              manager.input.firing = false;
            }}
            onPointerLeave={() => {
              manager.input.firing = false;
            }}
            onPointerCancel={() => {
              manager.input.firing = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") manager.fire();
            }}
          >
            <Crosshair className="size-5" aria-hidden />
            Disparar
          </button>
        </div>
      </div>
    </main>
  );
}