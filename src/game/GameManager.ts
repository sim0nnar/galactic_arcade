import { BossController } from "./controller/BossController";
import { BulletController } from "./controller/BulletController";
import { CollisionController } from "./controller/CollisionController";
import { EnemyController } from "./controller/EnemyController";
import { EnemyFactory } from "./controller/EnemyFactory";
import { LevelController, MAX_LEVEL } from "./controller/LevelController";
import { PlayerController } from "./controller/PlayerController";
import { PowerUpController } from "./controller/PowerUpController";
import {
  GameStatus,
  type Enemy,
  type GameEvent,
  type GameInput,
  type GameRecord,
  type GameSettings,
  type GameState,
  type HudSnapshot,
  type Star,
} from "./model/types";
import {
  BOSS_WARNING_MS,
  BULLET_SPEEDS,
  DEFAULT_SETTINGS,
  ENERGY_MAX,
  ENERGY_PER_KILL,
  FIRE_COOLDOWN_MS,
  INVULNERABLE_MS,
  LEVEL_BANNER_MS,
  MAX_LIVES,
  RAPID_FIRE_COOLDOWN_MS,
  SHIELD_BREAK_INVULNERABLE_MS,
  SPECIAL_BOSS_DAMAGE,
  SPECIAL_ENEMY_DAMAGE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "./utils/constants";
import type { Rng } from "./utils/math";

const ENEMY_COLORS: Record<Enemy["type"], string> = {
  BASIC: "#5dfc9b",
  FAST: "#ffe14d",
  SWEEPER: "#b48cff",
  CHASER: "#ff5fb0",
  TANK: "#ff8a3d",
};

/**
 * Coordina la lógica general de la partida (HU-01 T04).
 * No dibuja ni reproduce sonido: avisa de lo ocurrido mediante eventos.
 */
export class GameManager {
  state: GameState;
  input: GameInput = { moveDir: 0, targetX: null, firing: false };
  settings: GameSettings = { ...DEFAULT_SETTINGS };
  onEvent: ((event: GameEvent) => void) | null = null;

  private readonly rng: Rng;

  constructor(options: { rng?: Rng } = {}) {
    this.rng = options.rng ?? Math.random;
    this.state = this.createState(0);
  }

  // ---------- Estados de la partida (HU-04) ----------

  start(): void {
    this.state = this.createState(this.state.score.record, this.state.stars);
    this.state.status = GameStatus.PLAYING;
    this.state.levelBannerMs = LEVEL_BANNER_MS;
    this.input = { moveDir: 0, targetX: null, firing: false };
  }

  restart(): void {
    this.start();
  }

  pause(): void {
    if (this.state.status === GameStatus.PLAYING) this.state.status = GameStatus.PAUSED;
  }

  resume(): void {
    if (this.state.status === GameStatus.PAUSED) this.state.status = GameStatus.PLAYING;
  }

  toMenu(): void {
    this.state = this.createState(this.state.score.record, this.state.stars);
  }

  setRecord(record: number): void {
    this.state.score.record = Math.max(this.state.score.record, record);
  }

  // ---------- Acciones del jugador ----------

  /** Dispara si ya pasó el tiempo de espera entre disparos (HU-02 T09). */
  fire(): boolean {
    const s = this.state;
    if (s.status !== GameStatus.PLAYING || s.player.fireCooldownMs > 0) return false;
    const speed = BULLET_SPEEDS[this.settings.bulletSpeed];
    s.bullets.push(...BulletController.createPlayerShots(s.player, speed));
    s.player.fireCooldownMs = s.player.rapidMs > 0 ? RAPID_FIRE_COOLDOWN_MS : FIRE_COOLDOWN_MS;
    this.emit("shoot");
    return true;
  }

  /** Bomba de energía: limpia los disparos enemigos y daña todo lo que hay en pantalla. */
  useSpecial(): boolean {
    const s = this.state;
    if (s.status !== GameStatus.PLAYING || s.player.energy < ENERGY_MAX) return false;
    s.player.energy = 0;
    for (const b of s.enemyBullets) b.active = false;
    for (const enemy of s.enemies) {
      if (!enemy.active || enemy.y + enemy.height < 0) continue;
      enemy.hp -= SPECIAL_ENEMY_DAMAGE;
      enemy.hitFlashMs = 120;
      if (enemy.hp <= 0) {
        enemy.active = false;
        this.onEnemyDestroyed(enemy, false);
      }
    }
    if (s.boss && !s.boss.entering) {
      s.boss.hp = Math.max(0, s.boss.hp - SPECIAL_BOSS_DAMAGE);
      s.boss.hitFlashMs = 150;
    }
    s.shakeMs = 350;
    this.spawnExplosion(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, "#7df9ff", 40, 420);
    this.emit("special");
    return true;
  }

  // ---------- Ciclo de actualización ----------

  update(dtMs: number): void {
    const s = this.state;
    const dt = Math.min(Math.max(dtMs, 0), 50);
    const dtSec = dt / 1000;

    this.updateStars(dtSec);
    if (s.status === GameStatus.PAUSED) return;
    this.updateParticles(dt);
    s.shakeMs = Math.max(0, s.shakeMs - dt);
    if (s.status !== GameStatus.PLAYING) return;

    s.elapsedMs += dt;
    s.levelBannerMs = Math.max(0, s.levelBannerMs - dt);

    PlayerController.update(s.player, this.input, dtSec);
    if (this.input.firing || this.settings.autoFire) this.fire();

    BulletController.update(s.bullets, dtSec);
    BulletController.update(s.enemyBullets, dtSec);

    this.updateSpawning(dt);
    for (const enemy of s.enemies) EnemyController.update(enemy, s, dtSec, this.rng);
    if (s.boss) BossController.update(s.boss, s, dtSec, this.rng);
    PowerUpController.update(s.powerUps, dtSec);

    this.resolveCollisions();
    if (this.state.status === GameStatus.PLAYING) this.checkProgress();
    this.removeInactive();
  }

  private updateSpawning(dt: number): void {
    const s = this.state;
    if (s.bossPending) {
      s.bossWarningMs -= dt;
      if (s.bossWarningMs <= 0) {
        s.bossWarningMs = 0;
        s.bossPending = false;
        s.boss = BossController.create(LevelController.get(s.level).bossTier);
      }
      return;
    }
    if (s.boss) return;

    const config = LevelController.get(s.level);
    if (s.killsInLevel >= config.killsToAdvance) return;
    s.spawnTimerMs -= dt;
    if (s.spawnTimerMs <= 0) {
      s.spawnTimerMs = config.spawnIntervalMs;
      const type = LevelController.pickEnemyType(config, this.rng);
      s.enemies.push(EnemyFactory.create(type, config.speedMultiplier, this.rng));
    }
  }

  private resolveCollisions(): void {
    const s = this.state;

    const { destroyed, hits } = CollisionController.bulletsVsEnemies(s.bullets, s.enemies);
    for (const enemy of destroyed) this.onEnemyDestroyed(enemy, true);

    let bossHits = 0;
    if (s.boss) {
      bossHits = CollisionController.bulletsVsBoss(s.bullets, s.boss);
      if (s.boss.hp <= 0) this.onBossDefeated();
    }
    if (hits + bossHits > destroyed.length) this.emit("hit");
    if (this.state.status !== GameStatus.PLAYING) return;

    for (const enemy of CollisionController.enemiesVsPlayer(s.enemies, s.player)) {
      enemy.active = false;
      this.spawnExplosion(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
        ENEMY_COLORS[enemy.type],
        14,
      );
      this.damagePlayer(enemy.damage);
    }
    if (CollisionController.enemyBulletsVsPlayer(s.enemyBullets, s.player) > 0) {
      this.damagePlayer(1);
    }
    if (s.boss && CollisionController.intersects(s.boss, CollisionController.playerHitbox(s.player))) {
      this.damagePlayer(2);
    }

    for (const powerUp of CollisionController.powerUpsVsPlayer(s.powerUps, s.player)) {
      powerUp.active = false;
      PowerUpController.apply(s.player, powerUp.type);
      this.emit("powerUp");
    }
  }

  /**
   * Un impacto válido resta una sola vida y activa un periodo de protección,
   * así una misma colisión no descuenta varias vidas (HU-04 T03, T04).
   * `strength` solo cambia la fuerza del temblor de pantalla.
   */
  damagePlayer(strength = 1): boolean {
    const s = this.state;
    const player = s.player;
    if (s.status !== GameStatus.PLAYING || player.invulnerableMs > 0) return false;

    if (player.shieldMs > 0) {
      player.shieldMs = 0;
      player.invulnerableMs = SHIELD_BREAK_INVULNERABLE_MS;
      this.emit("hit");
      return false;
    }

    player.lives -= 1;
    player.invulnerableMs = INVULNERABLE_MS;
    s.shakeMs = 180 + strength * 110;
    this.spawnExplosion(player.x + player.width / 2, player.y + player.height / 2, "#7df9ff", 18);
    if (player.lives <= 0) {
      player.lives = 0;
      s.status = GameStatus.GAME_OVER;
      this.emit("gameOver");
    } else {
      this.emit("playerHit");
    }
    return true;
  }

  private onEnemyDestroyed(enemy: Enemy, canDrop: boolean): void {
    const s = this.state;
    this.addScore(enemy.points);
    s.enemiesKilled += 1;
    if (!s.boss && !s.bossPending) s.killsInLevel += 1;
    s.player.energy = Math.min(ENERGY_MAX, s.player.energy + ENERGY_PER_KILL);
    this.spawnExplosion(
      enemy.x + enemy.width / 2,
      enemy.y + enemy.height / 2,
      ENEMY_COLORS[enemy.type],
      enemy.type === "TANK" ? 22 : 12,
    );
    if (canDrop) {
      const drop = PowerUpController.maybeDrop(enemy, this.rng);
      if (drop) s.powerUps.push(drop);
    }
    this.emit("explosion");
  }

  private onBossDefeated(): void {
    const s = this.state;
    const boss = s.boss;
    if (!boss) return;
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;
    // Recompensa: puntos, una vida y una mejora (HU-09 T08).
    this.addScore(500 * boss.tier);
    s.player.lives = Math.min(MAX_LIVES, s.player.lives + 1);
    s.powerUps.push(PowerUpController.create("TRIPLE", cx, cy));
    this.spawnExplosion(cx, cy, "#ff5fb0", 60, 380);
    this.spawnExplosion(cx, cy, "#ffe14d", 40, 260);
    s.shakeMs = 600;
    s.boss = null;
    for (const b of s.enemyBullets) b.active = false;
    this.emit("bossDefeated");
    this.advanceLevel();
  }

  private checkProgress(): void {
    const s = this.state;
    if (s.boss || s.bossPending) return;
    const config = LevelController.get(s.level);
    if (s.killsInLevel < config.killsToAdvance) return;
    if (config.bossTier > 0) {
      // Condición de aparición del jefe: completar la oleada del nivel.
      s.bossPending = true;
      s.bossWarningMs = BOSS_WARNING_MS;
      this.emit("bossWarning");
      return;
    }
    this.advanceLevel();
  }

  private advanceLevel(): void {
    const s = this.state;
    if (s.level >= MAX_LEVEL) {
      s.status = GameStatus.VICTORY;
      this.emit("victory");
      return;
    }
    s.level += 1;
    s.killsInLevel = 0;
    s.spawnTimerMs = 1500;
    s.levelBannerMs = LEVEL_BANNER_MS;
    this.emit("levelUp");
  }

  private addScore(points: number): void {
    const score = this.state.score;
    score.current += points;
    if (score.current > score.record) score.record = score.current;
  }

  private removeInactive(): void {
    const s = this.state;
    s.bullets = s.bullets.filter((b) => b.active);
    s.enemyBullets = s.enemyBullets.filter((b) => b.active);
    s.enemies = s.enemies.filter((e) => e.active);
    s.powerUps = s.powerUps.filter((p) => p.active);
  }

  // ---------- Efectos ----------

  private spawnExplosion(x: number, y: number, color: string, count: number, power = 190): void {
    const particles = this.state.particles;
    // Límite para que las explosiones no afecten el rendimiento (HU-11 T07).
    const room = Math.max(0, 320 - particles.length);
    for (let i = 0; i < Math.min(count, room); i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = (0.25 + this.rng() * 0.75) * power;
      const life = 320 + this.rng() * 420;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        lifeMs: life,
        maxLifeMs: life,
        size: 1.5 + this.rng() * 3,
        color: this.rng() < 0.25 ? "#ffffff" : color,
      });
    }
  }

  private updateParticles(dt: number): void {
    const s = this.state;
    const dtSec = dt / 1000;
    for (const p of s.particles) {
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.lifeMs -= dt;
    }
    s.particles = s.particles.filter((p) => p.lifeMs > 0);
  }

  private updateStars(dtSec: number): void {
    for (const star of this.state.stars) {
      star.y += star.speed * dtSec;
      if (star.y > WORLD_HEIGHT) {
        star.y = -2;
        star.x = this.rng() * WORLD_WIDTH;
      }
    }
  }

  private createStars(): Star[] {
    const stars: Star[] = [];
    for (let i = 0; i < 90; i++) {
      const depth = this.rng();
      stars.push({
        x: this.rng() * WORLD_WIDTH,
        y: this.rng() * WORLD_HEIGHT,
        speed: 18 + depth * 110,
        size: 0.6 + depth * 1.8,
      });
    }
    return stars;
  }

  private createState(record: number, stars?: Star[]): GameState {
    return {
      status: GameStatus.MENU,
      player: PlayerController.create(),
      enemies: [],
      bullets: [],
      enemyBullets: [],
      powerUps: [],
      particles: [],
      stars: stars ?? this.createStars(),
      boss: null,
      bossPending: false,
      bossWarningMs: 0,
      levelBannerMs: 0,
      score: { current: 0, record },
      level: 1,
      killsInLevel: 0,
      enemiesKilled: 0,
      elapsedMs: 0,
      spawnTimerMs: 900,
      shakeMs: 0,
    };
  }

  // ---------- Datos para la interfaz y el historial ----------

  getHud(): HudSnapshot {
    const s = this.state;
    const p = s.player;
    const powerUps: HudSnapshot["powerUps"] = [];
    if (p.tripleMs > 0) powerUps.push({ type: "TRIPLE", secs: Math.ceil(p.tripleMs / 1000) });
    if (p.rapidMs > 0) powerUps.push({ type: "RAPID", secs: Math.ceil(p.rapidMs / 1000) });
    if (p.shieldMs > 0) powerUps.push({ type: "SHIELD", secs: Math.ceil(p.shieldMs / 1000) });

    let banner: string | null = null;
    if (s.status === GameStatus.PLAYING) {
      if (s.bossPending) banner = "¡ALERTA! JEFE ACERCÁNDOSE";
      else if (s.levelBannerMs > 0) banner = `NIVEL ${s.level}`;
    }

    return {
      status: s.status,
      lives: p.lives,
      score: s.score.current,
      record: s.score.record,
      level: s.level,
      energy: Math.round(p.energy),
      kills: Math.min(s.killsInLevel, LevelController.get(s.level).killsToAdvance),
      killsTarget: LevelController.get(s.level).killsToAdvance,
      enemiesKilled: s.enemiesKilled,
      durationSec: Math.floor(s.elapsedMs / 1000),
      powerUps,
      boss: s.boss
        ? { name: s.boss.name, hp: s.boss.hp, maxHp: s.boss.maxHp, phase: s.boss.phase }
        : null,
      banner,
    };
  }

  buildRecord(now: Date = new Date()): GameRecord {
    const s = this.state;
    return {
      date: now.toISOString(),
      score: s.score.current,
      level: s.level,
      enemiesKilled: s.enemiesKilled,
      durationSec: Math.round(s.elapsedMs / 1000),
      result: s.status === GameStatus.VICTORY ? "VICTORY" : "GAME_OVER",
    };
  }

  private emit(event: GameEvent): void {
    this.onEvent?.(event);
  }
}

export { ENEMY_COLORS };