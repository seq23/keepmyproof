export interface DeviceGateRecord {
  version: string; device: string; run: string; commit?: string;
  checks: Record<string, boolean>; evidence: Record<string, string>; storeBuild?: string;
  purchase?: { build: string; date: string; tappedBy: string; restored: boolean; how: string };
  ownerWaiver?: { check: string; build: string; by: string; date: string };
}
export declare function record(result: unknown, o: { run: string; version: string | undefined }): DeviceGateRecord;
export declare function recordPurchase(existing: DeviceGateRecord | null, o: { build?: string; date?: string; by?: string; restored?: boolean; version: string | undefined; now?: number }): DeviceGateRecord & { purchase: NonNullable<DeviceGateRecord['purchase']> };
export declare function recordWaiver(existing: DeviceGateRecord | null, o: { build?: string; by?: string; date?: string; version: string | undefined; now?: number }): DeviceGateRecord & { ownerWaiver: NonNullable<DeviceGateRecord['ownerWaiver']> };
