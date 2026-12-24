export declare const MENTIONS: Record<string, RegExp>;
export declare function mentions(text: string): Record<string, boolean>;
export declare function readAll(apps: any[], options?: { today?: string; pause?: number; read?: (row: any) => Promise<{ label: string; app: string; owner: string; url: string; text: string }> }): Promise<{ hand: string[]; never: string[] }>;
