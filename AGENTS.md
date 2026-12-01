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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Potluck rules live as pure functions in `src/lib/potluck/rules.ts` (tested in `src/test/potluck-rules.test.ts`); pages send `PotluckAction` data through `src/lib/potluck/store.tsx`, and `potluck.functions.ts` re-applies the rule server-side to the latest saved potluck so every visitor shares one validated copy.
- The potluck is one JSON row in `potluck_state` with a `version` column; writes are compare-and-swap with retries so simultaneous claims don't overwrite each other. The table has no RLS policies: only server functions (service role) touch it.
- Visual styles live as component classes in `src/styles.css` using oklch tokens; components use those class names, not color utilities, so the palette stays in one place.
