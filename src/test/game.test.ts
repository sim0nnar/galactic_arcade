import { describe, expect, it } from "vitest";

import { BulletController } from "@/game/controller/BulletController";
import { CollisionController } from "@/game/controller/CollisionController";
import { ENEMY_SPECS, EnemyFactory } from "@/game/controller/EnemyFactory";
import { LEVELS } from "@/game/controller/LevelController";
import { BossController } from "@/game/controller/BossController";
import { GameManager } from "@/game/GameManager";
import { GameStatus, type Enemy, type GameRecord } from "@/game/model/types";
import { RecordStore, type KeyValueStorage } from "@/game/storage/RecordStore";
import { PLAYER_LIVES, WORLD_WIDTH } from "@/game/utils/constants";

const rng = () => 0.5;

/** Partida en marcha sin disparo automático ni enemigos nuevos, para probar una regla a la vez. */
function startedManager(): GameManager {
  const manager = new GameManager({ rng });
  manager.settings = { ...manager.settings, autoFire: false };
  manager.start();
  manager.state.spawnTimerMs = Number.MAX_SAFE_INTEGER;
  return manager;
}

function enemyAt(type: Enemy["type"], x: number, y: number): Enemy {
  const enemy = EnemyFactory.create(type, 1, rng);
  enemy.x = x;
  enemy.y = y;
  return enemy;
}

function enemyOnPlayer(manager: GameManager): Enemy {
  const { player } = manager.state;
  return enemyAt("BASIC", player.x, player.y);
}

function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe("Disparos (HU-02)", () => {
  it("limita la frecuencia: dos disparos seguidos crean un solo proyectil", () => {
    const manager = startedManager();
    expect(manager.fire()).toBe(true);
    expect(manager.fire()).toBe(false);
    expect(manager.state.bullets).toHaveLength(1);
  });

  it("los proyectiles suben y desaparecen al salir del escenario", () => {
    const manager = startedManager();
    manager.fire();
    const startY = manager.state.bullets[0]?.y ?? 0;
    manager.update(16);
    expect(manager.state.bullets[0]?.y ?? startY).toBeLessThan(startY);
    for (let i = 0; i < 200; i++) manager.update(16);
    expect(manager.state.bullets).toHaveLength(0);
  });
});

describe("Colisiones (HU-03)", () => {
  it("detecta la intersección entre rectángulos", () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(CollisionController.intersects(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(true);
    expect(CollisionController.intersects(a, { x: 10, y: 0, width: 10, height: 10 })).toBe(false);
  });

  it("un mismo proyectil solo impacta a un enemigo", () => {
    const player = startedManager().state.player;
    const [bullet] = BulletController.createPlayerShots(player, 600);
    if (!bullet) throw new Error("sin proyectil");
    const first = enemyAt("BASIC", bullet.x - 5, bullet.y - 5);
    const second = enemyAt("BASIC", bullet.x - 5, bullet.y - 5);
    const { destroyed } = CollisionController.bulletsVsEnemies([bullet], [first, second]);
    expect(destroyed).toEqual([first]);
    expect(second.active).toBe(true);
    expect(bullet.active).toBe(false);
  });

  it("resuelve varios impactos independientes en la misma actualización", () => {
    const player = startedManager().state.player;
    const bullets = BulletController.createPlayerShots({ ...player, tripleMs: 1 }, 600);
    expect(bullets).toHaveLength(3);

    // Separa los dos primeros proyectiles para que cada uno alcance un enemigo distinto.
    const firstBullet = bullets[0];
    const secondBullet = bullets[1];
    if (!firstBullet || !secondBullet) throw new Error("faltan proyectiles");
    secondBullet.x = firstBullet.x + 60;

    const firstEnemy = enemyAt("BASIC", firstBullet.x - 5, firstBullet.y - 5);
    const secondEnemy = enemyAt("BASIC", secondBullet.x - 5, secondBullet.y - 5);
    const result = CollisionController.bulletsVsEnemies(
      [firstBullet, secondBullet],
      [firstEnemy, secondEnemy],
    );

    expect(result.hits).toBe(2);
    expect(result.destroyed).toEqual([firstEnemy, secondEnemy]);
    expect(firstEnemy.active).toBe(false);
    expect(secondEnemy.active).toBe(false);
    expect(firstBullet.active).toBe(false);
    expect(secondBullet.active).toBe(false);
  });

  it("un enemigo resistente necesita tantos impactos como su resistencia", () => {
    const tank = enemyAt("TANK", 100, 100);
    for (let hit = 1; hit <= ENEMY_SPECS.TANK.hp; hit++) {
      const bullet = BulletController.createEnemyBullet(120, 120, 0, 0);
      const { destroyed } = CollisionController.bulletsVsEnemies([bullet], [tank]);
      expect(destroyed.length).toBe(hit === ENEMY_SPECS.TANK.hp ? 1 : 0);
    }
  });

  it("el punto débil del jefe recibe daño doble", () => {
    const boss = BossController.create(1);
    boss.entering = false;
    const weak = BossController.weakPoint(boss);
    const critical = BulletController.createEnemyBullet(weak.x + 10, weak.y + 10, 0, 0);
    CollisionController.bulletsVsBoss([critical], boss);
    expect(boss.hp).toBe(boss.maxHp - 2);
    const normal = BulletController.createEnemyBullet(boss.x + 20, boss.y + 20, 0, 0);
    CollisionController.bulletsVsBoss([normal], boss);
    expect(boss.hp).toBe(boss.maxHp - 3);
  });
});

describe("Vidas y estados (HU-04)", () => {
  it("un impacto resta una vida y la protección evita perder otra enseguida", () => {
    const manager = startedManager();
    expect(manager.state.player.lives).toBe(PLAYER_LIVES);
    manager.state.enemies.push(enemyOnPlayer(manager));
    manager.update(16);
    expect(manager.state.player.lives).toBe(PLAYER_LIVES - 1);
    manager.state.enemies.push(enemyOnPlayer(manager));
    manager.update(16);
    expect(manager.state.player.lives).toBe(PLAYER_LIVES - 1);
  });

  it("al llegar a cero vidas termina la partida", () => {
    const manager = startedManager();
    for (let life = 0; life < PLAYER_LIVES; life++) {
      manager.state.player.invulnerableMs = 0;
      manager.state.enemies.push(enemyOnPlayer(manager));
      manager.update(16);
    }
    expect(manager.state.player.lives).toBe(0);
    expect(manager.state.status).toBe(GameStatus.GAME_OVER);
  });

  it("el escudo absorbe un impacto sin perder vida", () => {
    const manager = startedManager();
    manager.state.player.shieldMs = 5000;
    manager.state.enemies.push(enemyOnPlayer(manager));
    manager.update(16);
    expect(manager.state.player.lives).toBe(PLAYER_LIVES);
    expect(manager.state.player.shieldMs).toBe(0);
  });

  it("en pausa nada se mueve y al reanudar continúa", () => {
    const manager = startedManager();
    manager.state.enemies.push(enemyAt("BASIC", 100, 100));
    manager.pause();
    manager.update(16);
    expect(manager.state.enemies[0]?.y).toBe(100);
    manager.resume();
    manager.update(16);
    expect(manager.state.enemies[0]?.y).toBeGreaterThan(100);
  });
});

describe("Puntuación (HU-05)", () => {
  it("destruir un enemigo suma sus puntos y reiniciar pone el marcador en cero", () => {
    const manager = startedManager();
    manager.fire();
    const bullet = manager.state.bullets[0];
    if (!bullet) throw new Error("sin proyectil");
    manager.state.enemies.push(enemyAt("FAST", bullet.x - 10, bullet.y - 40));
    manager.update(16);
    expect(manager.state.score.current).toBe(ENEMY_SPECS.FAST.points);
    expect(manager.state.score.record).toBe(ENEMY_SPECS.FAST.points);
    manager.restart();
    expect(manager.state.score.current).toBe(0);
    expect(manager.state.score.record).toBe(ENEMY_SPECS.FAST.points);
    expect(manager.state.player.lives).toBe(PLAYER_LIVES);
  });
});

describe("Enemigos, niveles y jefes (HU-06, HU-07, HU-09)", () => {
  it("los enemigos nacen dentro de los límites del escenario", () => {
    for (const type of Object.keys(ENEMY_SPECS) as Enemy["type"][]) {
      for (const roll of [0, 0.5, 0.999]) {
        const enemy = EnemyFactory.create(type, 1, () => roll);
        expect(enemy.x).toBeGreaterThanOrEqual(0);
        expect(enemy.x + enemy.width).toBeLessThanOrEqual(WORLD_WIDTH);
      }
    }
  });

  it("cada nivel es más rápido y genera enemigos más seguido que el anterior", () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const prev = LEVELS[i - 1];
      const next = LEVELS[i];
      if (!prev || !next) throw new Error("nivel faltante");
      expect(next.speedMultiplier).toBeGreaterThan(prev.speedMultiplier);
      expect(next.spawnIntervalMs).toBeLessThan(prev.spawnIntervalMs);
    }
  });

  it("al completar la oleada de un nivel sin jefe se pasa al siguiente", () => {
    const manager = startedManager();
    manager.state.killsInLevel = LEVELS[0]?.killsToAdvance ?? 0;
    manager.update(16);
    expect(manager.state.level).toBe(2);
    expect(manager.state.killsInLevel).toBe(0);
  });

  it("el jefe aparece tras la oleada del nivel 3 y derrotar al último da la victoria", () => {
    const manager = startedManager();
    manager.state.level = 3;
    manager.state.killsInLevel = LEVELS[2]?.killsToAdvance ?? 0;
    manager.update(16);
    expect(manager.state.bossPending).toBe(true);
    for (let i = 0; i < 80; i++) manager.update(50);
    expect(manager.state.boss).not.toBeNull();

    manager.state.level = 5;
    const boss = manager.state.boss;
    if (!boss) throw new Error("sin jefe");
    boss.entering = false;
    boss.hp = 1;
    manager.state.player.invulnerableMs = 60000;
    manager.state.bullets.push(BulletController.createEnemyBullet(boss.x + 20, boss.y + 20, 0, 0));
    manager.update(1);
    expect(manager.state.status).toBe(GameStatus.VICTORY);
  });
});

describe("Persistencia (HU-12)", () => {
  const record = (score: number, level: number): GameRecord => ({
    date: "2026-01-01T00:00:00.000Z",
    score,
    level,
    enemiesKilled: 5,
    durationSec: 60,
    result: "GAME_OVER",
  });

  it("conserva los resultados, ordena la clasificación y calcula las estadísticas", () => {
    const storage = memoryStorage();
    const store = new RecordStore(storage);
    store.saveRecord(record(120, 2));
    store.saveRecord(record(900, 4));
    store.saveRecord(record(300, 3));

    // Otra instancia sobre el mismo almacenamiento: simula cerrar y abrir el juego.
    const reopened = new RecordStore(storage);
    expect(reopened.getRanking().map((r) => r.score)).toEqual([900, 300, 120]);
    expect(reopened.getStats()).toEqual({ gamesPlayed: 3, bestScore: 900, maxLevel: 4 });
  });
});