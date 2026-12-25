export interface ProcessGone {
  type: string;
  reason: string;
  exitCode: number | null;
  atStart: boolean;
  count: number;
}

export interface LaunchRecord {
  version: string;
  starting: boolean;
  gpuOff: boolean;
  why: "start" | "gpu" | null;
  /** Whether this run began without the graphics card. */
  cardOffAtStart?: boolean;
  /** The first process of this run that ended badly. */
  gone?: ProcessGone;
  /** Whether this run restarted the app without the card. */
  restarted?: boolean;
  /** How an earlier run ended badly, as a telemetry error code, until the page has sent it. */
  report?: string | null;
}

export function beginLaunch(previous: unknown, version: string): LaunchRecord;
export function launchEnded(record: LaunchRecord): LaunchRecord;
export function afterProcessGone(record: LaunchRecord, details: { type?: string; reason?: string } | null | undefined): LaunchRecord;
export function noteGone(record: LaunchRecord, gone: { type?: string; reason?: string; exitCode?: number | null } | null | undefined): LaunchRecord;
export function launchReport(last: LaunchRecord | null | undefined): string | null;
export function restartWithoutCard(before: LaunchRecord | null | undefined, after: LaunchRecord | null | undefined): boolean;
export function isOwnProcess(listing: unknown, exe: unknown): boolean;
export function waitForServer(url: string, limits?: { ms?: number; attemptMs?: number }): Promise<void>;
