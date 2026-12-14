<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture

- Game code lives in `src/game`, split into `model`, `controller`, `audio`, `storage`, `ui`, `utils`, with `GameManager.ts` coordinating a match. Why: the course brief (HU-01) grades this package layout.
- `GameManager` and controllers stay free of React, canvas, audio and storage; they report through `onEvent`. Why: rules must be unit-testable and `GameScreen` must not hold game logic.
- Balance values (lives, cooldowns, speeds, level rules, enemy specs) live in `utils/constants.ts`, `EnemyFactory.ts` and `LevelController.ts`, never inline in the UI.
- Records and settings persist in `localStorage` via `RecordStore`. Why: the brief asks for local on-device storage.
- Game rule tests go in `src/test/game.test.ts`; keep `docs/ARQUITECTURA.md` in sync when packages or classes change.
- UI copy and code comments are in Spanish.