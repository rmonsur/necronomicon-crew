// Reads Necronomicon state for the Referee page. Deterministic file reads only: no network, no LLM.
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

/** Loads the built @necro/core packages from a checkout of the necronomicon repo. */
export async function loadCore(necroHome) {
  const lite = await import(pathToFileURL(join(necroHome, "packages/core/dist/lite.js")).href);
  const node = await import(pathToFileURL(join(necroHome, "packages/core/dist/node.js")).href);
  const core = await import(pathToFileURL(join(necroHome, "packages/core/dist/index.js")).href);
  return { ...lite, ...node, verifyReceipt: core.verifyReceipt };
}

async function findReceipts(root, dir = root, depth = 0, out = []) {
  if (depth > 4) return out;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await findReceipts(root, path, depth + 1, out);
    else if (entry.name === "CONTRACT_DIFF.md") out.push(path);
  }
  return out;
}

function parseReceipt(text) {
  const field = (name) => new RegExp(`^${name}: (.*)$`, "m").exec(text)?.[1] ?? "";
  return {
    capability: field("capability"),
    verdict: field("verdict"),
    trials: Number(field("trials")),
    sha256: field("sha256"),
    issuedFor: field("issued_for"),
  };
}

/**
 * @param {string} necroHome checkout of the necronomicon repo (built)
 * @param {string} root project whose .kiro/necronomicon state is refereed
 * @param {{ refresh?: boolean }} options refresh re-runs the cross-worktree check
 */
export async function readState(necroHome, root, options = {}) {
  const core = await loadCore(necroHome);
  const loaded = await core.loadMap(root);
  if (!loaded.ok) return { ok: false, error: loaded.error };

  let collisions;
  if (options.refresh) {
    const worktrees = await core.listWorktrees(root);
    const swarm = await core.checkSwarm(root, worktrees);
    collisions = swarm.ok ? swarm.value.collisions : [];
  } else {
    collisions = await core.loadCollisions(root);
  }

  const summary = core.summarize(loaded.value);
  const receiptFiles = (await findReceipts(root)).sort();
  const receipts = [];
  for (const file of receiptFiles) {
    const text = await readFile(file, "utf8");
    receipts.push({
      path: relative(root, file).split(sep).join("/"),
      check: core.verifyReceipt(text),
      ...parseReceipt(text),
    });
  }
  return {
    ok: true,
    root,
    stats: {
      boundContracts: summary.bound,
      quarantined: summary.quarantined,
      lockedBreaches: summary.lockedBreaches,
      collisions: collisions.length,
    },
    collisions,
    receipts,
  };
}
