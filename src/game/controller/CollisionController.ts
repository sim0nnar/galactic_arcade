import type { Boss, Bullet, Enemy, Player, PowerUp, Rect } from "../model/types";
import { BossController } from "./BossController";

/** Detección de colisiones por intersección de rectángulos (HU-03). */
export class CollisionController {
  static intersects(a: Rect, b: Rect): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  /**
   * Aplica el daño de los proyectiles del jugador a los enemigos.
   * Cada proyectil impacta como máximo a un enemigo y luego se desactiva.
   */
  static bulletsVsEnemies(bullets: Bullet[], enemies: Enemy[]): { destroyed: Enemy[]; hits: number } {
    const destroyed: Enemy[] = [];
    let hits = 0;
    for (const bullet of bullets) {
      if (!bullet.active) continue;
      for (const enemy of enemies) {
        if (!enemy.active) continue;
        if (!CollisionController.intersects(bullet, enemy)) continue;
        bullet.active = false;
        enemy.hp -= bullet.damage;
        enemy.hitFlashMs = 90;
        hits += 1;
        if (enemy.hp <= 0) {
          enemy.active = false;
          destroyed.push(enemy);
        }
        break;
      }
    }
    return { destroyed, hits };
  }

  /** Daño de los proyectiles al jefe; el punto débil duplica el daño. */
  static bulletsVsBoss(bullets: Bullet[], boss: Boss): number {
    if (boss.entering) return 0;
    const weak = BossController.weakPoint(boss);
    let hits = 0;
    for (const bullet of bullets) {
      if (!bullet.active) continue;
      if (!CollisionController.intersects(bullet, boss)) continue;
      const critical = CollisionController.intersects(bullet, weak);
      bullet.active = false;
      boss.hp = Math.max(0, boss.hp - bullet.damage * (critical ? 2 : 1));
      boss.hitFlashMs = 90;
      hits += 1;
    }
    return hits;
  }

  /** Enemigos que tocan la nave. */
  static enemiesVsPlayer(enemies: Enemy[], player: Player): Enemy[] {
    const box = CollisionController.playerHitbox(player);
    return enemies.filter((e) => e.active && CollisionController.intersects(e, box));
  }

  /** Proyectiles enemigos que tocan la nave; se desactivan al impactar. */
  static enemyBulletsVsPlayer(bullets: Bullet[], player: Player): number {
    let hits = 0;
    for (const bullet of bullets) {
      if (!bullet.active) continue;
      if (CollisionController.intersects(bullet, CollisionController.playerHitbox(player))) {
        bullet.active = false;
        hits += 1;
      }
    }
    return hits;
  }

  static powerUpsVsPlayer(powerUps: PowerUp[], player: Player): PowerUp[] {
    return powerUps.filter((p) => p.active && CollisionController.intersects(p, player));
  }

  /** Zona de impacto algo menor que el dibujo, para que los roces no cuenten. */
  static playerHitbox(player: Player): Rect {
    return {
      x: player.x + 8,
      y: player.y + 8,
      width: player.width - 16,
      height: player.height - 12,
    };
  }
}