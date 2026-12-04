# necronomicon-crew

A Kiro Crew app that referees parallel workers editing code that [necronomicon](https://github.com/rmonsur/necronomicon) guards. It shows four live numbers (bound contracts, quarantined clauses, locked-scar breaches, cross-worker collisions), the active collision with both workers' AST symbol hashes, and the latest `CONTRACT_DIFF.md` receipts. No chat window is needed to read the state, and no LLM is involved in computing it.

## In a live Kiro Crew

![Necronomicon Referee in Kiro Crew, refereeing the necronomicon repository](docs/referee-necronomicon.png)

Running in Kiro Crew on Dec 5 2026, pointed at the [necronomicon](https://github.com/rmonsur/necronomicon) repository: 13 bound contracts, 0 quarantined, 0 locked breaches, 0 cross-worker collisions, and four transmutation receipts (ini, jsonselect, ms, optimist), each `VERIFIED_EQUIVALENT` at 2,000 trials and `VALID`.

Pointed at a separate project, it shows that project's own state: 7 bound contracts and no receipts ([screenshot](docs/referee-separate-project.png)). No live collision was staged in Crew; the collision path is covered by `npm test` with real git worktrees.

## How it works

```
Kiro Crew dashboard ──► ui/dist/index.mjs (React page, Crew SDK)
        │ fetch /apps/necronomicon-crew/api/state
        ▼
backend/server.mjs (Node, started by the Crew gateway)
        │ imports the built @necro/core of a necronomicon checkout
        ▼
.kiro/necronomicon/{map.json,swarm.json}  +  git worktrees  +  **/CONTRACT_DIFF.md
```

A collision exists when two or more workers changed the same anchored symbol to different results. `necro gate` exits 2 while one is active. The **Launch /haunt** button opens an unsent Kiro Crew chat with the `necro-referee` agent so a human decides which worker wins.

## Run it

```bash
git clone https://github.com/rmonsur/necronomicon && (cd necronomicon && npm install && npm run build)
git clone https://github.com/rmonsur/necronomicon-crew && cd necronomicon-crew
NECRONOMICON_HOME=../necronomicon npm test        # real git worktrees, real collision
(cd ui && npm install && npm run build)
kirocrew app install "$(pwd)" && kirocrew app enable necronomicon-crew
```

Environment for the backend: `NECRONOMICON_HOME` (built checkout, default `../necronomicon`), `NECRONOMICON_ROOT` (project to referee), `PORT` (assigned by the gateway).

The gateway does not pass environment variables to Node backends. To referee a project, write its path to `data/root` inside the installed app (`~/.kiro/crew/apps/necronomicon-crew/data/root`). The backend rereads it on every request and `data/` survives `kirocrew app update`. Without it the backend referees the necronomicon checkout.

The installed copy expects the checkout at `~/.kiro/crew/apps/necronomicon` (a symlink to your built necronomicon clone), because `../necronomicon` resolves from there.

## Verification status

| Claim | Evidence |
| :-- | :-- |
| Two worktrees editing one symbol produce a `SwarmCollision` and `necro gate` exits 2 | `npm test` (3 tests pass, real `git worktree`) |
| Identical edits do not collide | `npm test` |
| Backend serves `/health` and `/state`, read-only | `npm test` |
| UI bundle type-checks and builds | `cd ui && npm run typecheck && npm run build` |
| Installs and renders inside a running Kiro Crew | Verified on Kiro Crew 0.14.1 (macOS): installs, the Referee page renders live state (screenshots above), and the backend receives `PORT`. `ui.entry` is relative to the app's `ui/` folder, so it is `dist/index.mjs`, not `ui/dist/index.mjs`. The types in `ui/src/kirocrew-app-sdk.d.ts` are still a hand-written subset. |

## Kiro usage

Built with Kiro. `/.kiro/` holds the scoped steering file and the Requirements-First spec (`specs/08-crew-referee`). Licence: MIT.
