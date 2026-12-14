# Arquitectura de Galaxia X

Versión web (TypeScript + React + Canvas) del proyecto final. La organización sigue los
paquetes que pide la HU-01: `model`, `controller`, `game` (GameManager), `ui`, `audio`,
`storage` y `utils`.

## Diagrama de paquetes

```text
src/game
├── model/        Datos puros: Player, Bullet, Enemy, Boss, PowerUp, Score,
│                 GameState, GameStatus, GameRecord
├── controller/   Reglas de cada elemento, sin dibujo ni sonido
│   ├── PlayerController     movimiento y límites de la nave
│   ├── BulletController     crea, mueve y retira proyectiles
│   ├── EnemyFactory         crea enemigos según su tipo
│   ├── EnemyController      patrones de movimiento por tipo
│   ├── BossController       movimiento, fases, ataques y punto débil del jefe
│   ├── PowerUpController    aparición y efecto de las mejoras
│   ├── CollisionController  intersección de rectángulos
│   └── LevelController      reglas de cada nivel
├── GameManager   Coordina la partida: estados, ciclo de actualización,
│                 puntuación, vidas, progreso de niveles y eventos
├── audio/        AudioManager: efectos y música con Web Audio
├── storage/      RecordStore: historial, clasificación, estadísticas y ajustes
├── ui/           GameScreen, GameCanvas, renderer, Hud, menús y pantallas
└── utils/        Constantes de balance y funciones matemáticas
```

## Flujo de un fotograma

```text
GameScreen (bucle requestAnimationFrame)
   │ 1. manager.update(dt)
   ▼
GameManager ──► PlayerController ─► BulletController ─► EnemyController / BossController
   │                                  │
   │                                  ▼
   │                          CollisionController ─► puntos, vidas, mejoras
   │ eventos ("shoot", "explosion", "gameOver"...)
   ▼
GameScreen ──► AudioManager (sonido)   RecordStore (guardar resultado)
   │ 2. canvas.draw()        3. manager.getHud() → Hud (solo si cambió)
   ▼
GameCanvas → renderer.ts
```

## Responsabilidades

| Clase | Responsabilidad |
| --- | --- |
| `GameState` | Único lugar donde vive la información de la partida. |
| `GameManager` | Aplica las reglas en orden y cambia el estado (`MENU`, `PLAYING`, `PAUSED`, `GAME_OVER`, `VICTORY`). No conoce el canvas, React ni el audio. |
| Controladores | Cada uno resuelve una sola cosa y se puede probar por separado. |
| `GameScreen` | Conecta entradas (teclado, toque), bucle, sonido, guardado y pantallas. No contiene reglas. |
| `GameCanvas` / `renderer` | Solo dibujan lo que hay en `GameState`. |
| `Hud` y pantallas | Interfaz en React; se actualiza con `HudSnapshot`, el equivalente al estado observable de Compose. |
| `AudioManager` | Reproduce efectos según los eventos y la música de fondo. |
| `RecordStore` | Guarda en el dispositivo (`localStorage`, equivalente a DataStore). |

## Historias de usuario → código

| HU | Dónde está |
| --- | --- |
| HU-01 Arquitectura | Estructura de `src/game` y este documento |
| HU-02 Disparos | `BulletController`, `GameManager.fire()` |
| HU-03 Colisiones | `CollisionController` |
| HU-04 Vidas y estados | `GameManager.damagePlayer()`, `start/pause/resume/restart`, `overlays.tsx` |
| HU-05 Puntuación | `Score` en `GameState`, `ENEMY_SPECS.points`, `Hud`, `RecordsScreen` |
| HU-06 Enemigos | `EnemyFactory`, `EnemyController` (5 tipos) |
| HU-07 Niveles | `LevelController` (5 niveles) |
| HU-08 Mejoras | `PowerUpController` (triple, rápido, escudo, vida) + bomba de energía |
| HU-09 Jefes | `BossController` (3 fases, punto débil, aviso, recompensa) |
| HU-10 Interfaz | `screens.tsx`, `Hud.tsx`, `overlays.tsx` |
| HU-11 Efectos | `renderer.ts` (estrellas, estelas, explosiones), `AudioManager` |
| HU-12 Persistencia | `RecordStore` |

## Pruebas

`src/test/game.test.ts` cubre las reglas principales. Se ejecutan con `bunx vitest run`.