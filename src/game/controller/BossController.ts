import type { Boss, GameState, Rect } from "../model/types";
import { WORLD_WIDTH } from "../utils/constants";
import type { Rng } from "../utils/math";
import { BulletController } from "./BulletController";
import { EnemyFactory } from "./EnemyFactory";

/** Movimiento, fases y ataques del jefe (HU-09). */
export class BossController {
  static create(tier: number): Boss {
    const width = 170;
    const height = 92;
    const maxHp = tier >= 2 ? 120 : 65;
    return {
      tier,
      name: tier >= 2 ? "EMPERADOR VORAX" : "GUARDIÁN KRONN",
      x: WORLD_WIDTH / 2 - width / 2,
      y: -height - 10,
      width,
      height,
      maxHp,
      hp: maxHp,
      speed: tier >= 2 ? 85 : 65,
      dir: 1,
      phase: 1,
      attackTimerMs: 1200,
      attackCount: 0,
      entering: true,
      hitFlashMs: 0,
    };
  }

  /** Punto débil: el núcleo central recibe daño doble (HU-09 T06). */
  static weakPoint(boss: Boss): Rect {
    return { x: boss.x + boss.width / 2 - 17, y: boss.y + boss.height - 34, width: 34, height: 34 };
  }

  static phaseFor(boss: Boss): 1 | 2 | 3 {
    const ratio = boss.hp / boss.maxHp;
    if (ratio > 0.66) return 1;
    if (ratio > 0.33) return 2;
    return 3;
  }

  static update(boss: Boss, state: GameState, dtSec: number, rng: Rng): void {
    boss.hitFlashMs = Math.max(0, boss.hitFlashMs - dtSec * 1000);

    if (boss.entering) {
      boss.y += 70 * dtSec;
      if (boss.y >= 74) {
        boss.y = 74;
        boss.entering = false;
      }
      return;
    }

    boss.phase = BossController.phaseFor(boss);
    const speed = boss.speed * (1 + (boss.phase - 1) * 0.45);
    boss.x += boss.dir * speed * dtSec;
    if (boss.x <= 6) {
      boss.x = 6;
      boss.dir = 1;
    }
    if (boss.x + boss.width >= WORLD_WIDTH - 6) {
      boss.x = WORLD_WIDTH - 6 - boss.width;
      boss.dir = -1;
    }

    boss.attackTimerMs -= dtSec * 1000;
    if (boss.attackTimerMs <= 0) {
      boss.attackCount += 1;
      BossController.attack(boss, state, rng);
    }
  }

  private static attack(boss: Boss, state: GameState, rng: Rng): void {
    const ox = boss.x + boss.width / 2;
    const oy = boss.y + boss.height;
    const player = state.player;
    const aim = Math.atan2(
      player.y + player.height / 2 - oy,
      player.x + player.width / 2 - ox,
    );
    const shoot = (angle: number, speed: number) => {
      state.enemyBullets.push(
        BulletController.createEnemyBullet(ox, oy, Math.cos(angle) * speed, Math.sin(angle) * speed),
      );
    };

    if (boss.phase === 1) {
      // Fase 1: disparo dirigido a la nave.
      shoot(aim, 250);
      boss.attackTimerMs = 1100;
    } else if (boss.phase === 2) {
      // Fase 2: abanico de cinco proyectiles.
      for (let i = -2; i <= 2; i++) shoot(Math.PI / 2 + i * 0.24, 235);
      boss.attackTimerMs = 1300;
    } else {
      // Fase 3: alterna ráfagas radiales y disparos dirigidos, y llama refuerzos.
      if (boss.attackCount % 2 === 0) {
        const count = 12;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI + Math.PI / (count * 2);
          shoot(angle, 215);
        }
      } else {
        for (let i = -1; i <= 1; i++) shoot(aim + i * 0.16, 290);
      }
      if (boss.attackCount % 4 === 0) {
        state.enemies.push(EnemyFactory.create(boss.tier >= 2 ? "FAST" : "BASIC", 1.2, rng));
      }
      boss.attackTimerMs = 900;
    }
  }
}