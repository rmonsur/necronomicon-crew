// Hand-written subset of the declarations a running Kiro Crew serves at
// /vendor/kirocrew-app-sdk.d.ts. Replace this file with the host's copy:
//   curl --fail -o ui/src/kirocrew-app-sdk.d.ts http://localhost:5476/vendor/kirocrew-app-sdk.d.ts
declare module "@kirocrew/app-sdk" {
  export function useChatLauncher(): {
    openChat(options: { message?: string; autoSend?: boolean; agent?: string }): void;
  };
  export function useNotify(): (message: string) => void;
}

declare module "@kirocrew/app-sdk/ui" {
  import type { ReactNode } from "react";
  export function Card(props: { children?: ReactNode; className?: string }): ReactNode;
  export function CardTitle(props: { children?: ReactNode }): ReactNode;
  export function PageHeader(props: { title: string; subtitle?: string }): ReactNode;
  export function StatCard(props: { label: string; value: string | number; accent?: boolean }): ReactNode;
  export function Btn(props: { children?: ReactNode; onClick?: () => void }): ReactNode;
  export function Badge(props: { children?: ReactNode }): ReactNode;
  export function EmptyState(props: { title?: string; children?: ReactNode }): ReactNode;
}
