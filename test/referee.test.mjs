// R8.7: two parallel workers edit the same symbol -> a real SwarmCollision, and the gate blocks.
// Run with: NECRONOMICON_HOME=../necronomicon npm test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadCore, readState } from "../backend/state.mjs";
import { server } from "../backend/server.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const necroHome = resolve(process.env.NECRONOMICON_HOME ?? resolve(here, "../../necronomicon"));
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" });

const BASE = "export function parse(input: string) {\n  return input.trim();\n}\n";

async function project() {
  const core = await loadCore(necroHome);
  const root = mkdtempSync(join(tmpdir(), "crew-ref-"));
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src/parse.ts"), BASE);
  const symbols = new Map([["src/parse.ts", core.extractSymbols("src/parse.ts", BASE)]]);
  const bound = core.bindRequirement(
    core.emptyMap(),
    { id: "R-PARSE", text: "parse trims input", locked: false, anchors: [{ file: "src/parse.ts", symbol: "parse" }] },
    symbols,
  );
  assert.ok(bound.ok);
  await core.saveMap(root, bound.value);
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "base");
  return { core, root };
}

function worker(root, name, body) {
  const dir = `${root}-${name}`;
  git(root, "worktree", "add", "-q", "-b", name, dir);
  writeFileSync(join(dir, "src/parse.ts"), `export function parse(input: string) {\n  ${body}\n}\n`);
  return dir;
}

test("two workers changing the same symbol differently collide, and the gate exits 2", async () => {
  const { core, root } = await project();
  const a = worker(root, "wa", "return input.trim().toLowerCase();");
  const b = worker(root, "wb", "return input.trimEnd();");
  const swarm = await core.checkSwarm(root, [a, b]);
  assert.ok(swarm.ok);
  assert.equal(swarm.value.collisions.length, 1);
  assert.equal(swarm.value.collisions[0].workers.length, 2);
  const gate = await core.gateProject(root);
  assert.ok(gate.ok);
  assert.equal(gate.value.exitCode, 2);

  const state = await readState(necroHome, root);
  assert.equal(state.stats.collisions, 1);
  assert.equal(state.stats.boundContracts, 1);
});

test("two workers making the identical change do not collide", async () => {
  const { core, root } = await project();
  const a = worker(root, "wa", "return input.trim().toUpperCase();");
  const b = worker(root, "wb", "return input.trim().toUpperCase();");
  const swarm = await core.checkSwarm(root, [a, b]);
  assert.ok(swarm.ok);
  assert.equal(swarm.value.collisions.length, 0);
  assert.equal((await core.gateProject(root)).value.exitCode, 0);
});

test("backend serves state and health, and is read-only", async () => {
  const { root } = await project();
  process.env.NECRONOMICON_ROOT = root;
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${base}/health`)).status, 200);
  const state = await (await fetch(`${base}/apps/necronomicon-crew/api/state`)).json();
  assert.equal(state.ok, true);
  assert.equal((await fetch(`${base}/health`, { method: "POST" })).status, 405);
  server.close();
});
