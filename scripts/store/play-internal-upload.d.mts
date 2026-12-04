type Call = (method: string, path: string, body?: any, opt?: { url?: string; type?: string }) => Promise<any>;
export declare function internalTrack(internal: { releases?: { status?: string; versionCodes?: (string | number)[] }[] } | undefined, code: string | number): { track: 'internal'; releases: { status?: string; versionCodes?: (string | number)[] }[] };
export declare function upload(code: string | number, bytes: Uint8Array, opt: { call: Call; log?: (s: string) => void }): Promise<void>;
