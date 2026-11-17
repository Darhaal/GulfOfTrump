export interface LaunchRecord {
  version: string;
  starting: boolean;
  gpuOff: boolean;
  why: "start" | "gpu" | null;
}

export function beginLaunch(previous: unknown, version: string): LaunchRecord;
export function launchEnded(record: LaunchRecord): LaunchRecord;
export function afterProcessGone(record: LaunchRecord, details: { type?: string; reason?: string } | null | undefined): LaunchRecord;
export function isOwnProcess(listing: unknown, exe: unknown): boolean;
