import { useChatLauncher } from "@kirocrew/app-sdk";
import { Badge, Btn, Card, CardTitle, EmptyState, PageHeader, StatCard } from "@kirocrew/app-sdk/ui";
import { useCallback, useEffect, useState } from "react";

interface WorkerHash {
  worker: string;
  hash: string;
}

interface Collision {
  requirementId: string;
  file: string;
  symbol: string;
  workers: WorkerHash[];
}

interface Receipt {
  path: string;
  capability: string;
  verdict: string;
  trials: number;
  sha256: string;
  check: "VALID" | "TAMPERED" | "MALFORMED";
}

type State =
  | { ok: true; stats: Record<"boundContracts" | "quarantined" | "lockedBreaches" | "collisions", number>; collisions: Collision[]; receipts: Receipt[] }
  | { ok: false; error: string };

const STATE_URL = "/apps/necronomicon-crew/api/state";
const POLL_MS = 5000;

export default function Referee() {
  const [state, setState] = useState<State | undefined>();
  const { openChat } = useChatLauncher();

  const load = useCallback(async (refresh: boolean) => {
    try {
      const response = await fetch(`${STATE_URL}${refresh ? "?refresh=1" : ""}`);
      setState((await response.json()) as State);
    } catch (error) {
      setState({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  }, []);

  useEffect(() => {
    void load(true);
    const timer = setInterval(() => void load(false), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const launchHaunt = (collision: Collision): void =>
    openChat({
      agent: "necro-referee",
      autoSend: false,
      message: `/haunt Collision on ${collision.file}#${collision.symbol} (${collision.requirementId}) between ${collision.workers.map((w) => w.worker).join(" and ")}. Which version should win?`,
    });

  return (
    <>
      <PageHeader title="Necronomicon Referee" subtitle="Parallel workers, one contract" />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        {!state ? <EmptyState title="Reading .kiro/necronomicon">Loading…</EmptyState> : null}
        {state && !state.ok ? <EmptyState title="Referee backend error">{state.error}</EmptyState> : null}
        {state?.ok ? (
          <>
            <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(150px,1fr))] mb-6">
              <StatCard label="Bound contracts" value={state.stats.boundContracts} />
              <StatCard label="Quarantined (exit 0)" value={state.stats.quarantined} />
              <StatCard label="Locked breaches (exit 2)" value={state.stats.lockedBreaches} accent={state.stats.lockedBreaches > 0} />
              <StatCard label="Cross-worker collisions" value={state.stats.collisions} accent={state.stats.collisions > 0} />
            </div>

            {state.collisions.map((c) => (
              <Card key={`${c.requirementId}:${c.symbol}`}>
                <CardTitle>
                  Active collision: {c.file}#{c.symbol} <Badge>EXIT 2</Badge>
                </CardTitle>
                {c.workers.map((w) => (
                  <p key={w.worker} className="text-sm">
                    <strong>{w.worker}</strong> <code>{w.hash.slice(0, 16)}…</code>
                  </p>
                ))}
                <Btn onClick={() => launchHaunt(c)}>Launch /haunt in Kiro Crew chat</Btn>
              </Card>
            ))}
            {state.collisions.length === 0 ? <Card><CardTitle>No active collision</CardTitle></Card> : null}

            <Card>
              <CardTitle>Latest transmutation receipts</CardTitle>
              {state.receipts.length === 0 ? <p className="text-sm text-muted">No CONTRACT_DIFF.md found.</p> : null}
              {state.receipts.map((r) => (
                <p key={r.path} className="text-sm">
                  <strong>{r.capability}</strong> {r.verdict} · {r.trials.toLocaleString("en-US")} trials ·{" "}
                  <code>{r.sha256.slice(0, 12)}…</code> <Badge>{r.check}</Badge>
                </p>
              ))}
            </Card>
          </>
        ) : null}
      </div>
    </>
  );
}
