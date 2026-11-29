---
name: haunt
description: Resolve a Necronomicon swarm collision or locked-scar breach reported by the Referee app.
triggers: [haunt, collision, swarm, locked scar, necro gate]
always: false
---

# /haunt

1. Read the Referee state from the app (`/apps/necronomicon-crew/api/state`) or ask the user to open the Referee page.
2. For each `SwarmCollision`: state the symbol, the two workers and their hashes. Ask which worker wins. Do not merge both silently.
3. For a locked breach: show the scar and its regression vector. Only with an explicit instruction run `necro supersede <id> --allow-locked --reason "<why>"`.
4. After the user decides, tell the losing worker to rebase, then run `necro drift --summary` and report the counts.
