export declare const FOLDERS: string[];
export declare function fetchSourceText(url: string, opts?: { signal?: AbortSignal }): Promise<string>;
export declare function politeFetcher(fetchText: (url: string, opts: { signal?: AbortSignal }) => Promise<string>, opts?: { concurrency?: number; perHost?: number; signal?: AbortSignal }): (url: string) => Promise<string>;
export declare function notThePage(code: number, body: Buffer): string | null;
export declare function readFactsFiles(folders?: string[]): { folder: string; file: string; data: any }[];
export declare function verifyFacts(files: { folder: string; file: string; data: any }[], opts?: { fetchText?: (url: string, opts: { signal?: AbortSignal }) => Promise<string>; today?: string; previous?: Record<string, any>; keepOnFetchError?: boolean; concurrency?: number; perHost?: number; signal?: AbortSignal }): Promise<Record<string, { facts: Record<string, string>; stops: string[]; pages: number; checked: number; byHand: ByHand }>>;
export type ByHand = Record<string, { why: string; facts: number; last: string | null }>;
export declare function handList(results: { byHand: ByHand }[]): string[];
