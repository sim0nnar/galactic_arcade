import type { GameRecord, GameSettings, GameStats } from "../model/types";
import { DEFAULT_SETTINGS } from "../utils/constants";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface StoredData {
  records: GameRecord[];
  gamesPlayed: number;
  bestScore: number;
  maxLevel: number;
}

const DATA_KEY = "galaxia-x:data:v1";
const SETTINGS_KEY = "galaxia-x:settings:v1";
const MAX_RECORDS = 50;

const EMPTY: StoredData = { records: [], gamesPlayed: 0, bestScore: 0, maxLevel: 0 };

/** Guarda resultados, estadísticas y configuración en el dispositivo (HU-12). */
export class RecordStore {
  constructor(private readonly storage: KeyValueStorage | null) {}

  private read(): StoredData {
    try {
      const raw = this.storage?.getItem(DATA_KEY);
      if (!raw) return { ...EMPTY, records: [] };
      const parsed = JSON.parse(raw) as Partial<StoredData>;
      return {
        records: Array.isArray(parsed.records) ? parsed.records : [],
        gamesPlayed: Number(parsed.gamesPlayed) || 0,
        bestScore: Number(parsed.bestScore) || 0,
        maxLevel: Number(parsed.maxLevel) || 0,
      };
    } catch {
      return { ...EMPTY, records: [] };
    }
  }

  private write(data: StoredData): void {
    try {
      this.storage?.setItem(DATA_KEY, JSON.stringify(data));
    } catch {
      // Sin espacio o almacenamiento bloqueado: la partida sigue sin guardar.
    }
  }

  saveRecord(record: GameRecord): void {
    const data = this.read();
    data.records = [record, ...data.records].slice(0, MAX_RECORDS);
    data.gamesPlayed += 1;
    data.bestScore = Math.max(data.bestScore, record.score);
    data.maxLevel = Math.max(data.maxLevel, record.level);
    this.write(data);
  }

  /** Historial completo, del más reciente al más antiguo. */
  getHistory(): GameRecord[] {
    return this.read().records;
  }

  /** Clasificación: de mayor a menor puntuación. */
  getRanking(limit = 10): GameRecord[] {
    return [...this.read().records].sort((a, b) => b.score - a.score).slice(0, limit);
  }

  getStats(): GameStats {
    const { gamesPlayed, bestScore, maxLevel } = this.read();
    return { gamesPlayed, bestScore, maxLevel };
  }

  loadSettings(): GameSettings {
    try {
      const raw = this.storage?.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(settings: GameSettings): void {
    try {
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Igual que arriba: se ignora si no se puede guardar.
    }
  }
}