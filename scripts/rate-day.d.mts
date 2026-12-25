export declare const PLAN: URL;
export interface TurnedPage { path: string; file: string }
export declare function turnedPages(facts: unknown, from: string, to: string): TurnedPage[];
export declare function pageText(html: string): string;
export declare function wrongPages(pages: TurnedPage[], files: Record<string, string | Uint8Array>, get: (path: string) => Promise<{ status: number; text: string }>): Promise<[string, string][]>;
