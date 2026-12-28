export interface SitePage {
  path: string; file: string; group: string; index: boolean; external?: boolean; updated?: string;
  alt: Record<string, string> | null;
  state?: { folder: string; subtopic: string; code: string; lang: string; facts: number };
}
export interface SiteInput { facts: Record<string, any[]>; verified: Record<string, Record<string, string>>; translations?: Record<string, any>; toolFacts?: any[]; days?: Record<string, string>; today?: string }
export declare function loadFacts(): SiteInput & { facts: Record<string, any[]>; days: Record<string, string> };
export declare function rateTitle(data: any, facts: any[], code: string, l: string, today: string): string[];
export declare function render(input?: SiteInput): Record<string, string>;
export declare function renderAll(input?: SiteInput): { files: Record<string, string>; pages: SitePage[]; stops: string[]; model: Record<string, any[]> };
export declare function buildDay(now?: Date): string;
export declare function rateTurn(facts: { claim: string; rate?: { kind: string | string[]; usd: string; from?: string; until?: string } }[], lang: string, today: string, state: string): { lead: string; pair: Set<number>; ends: Map<number, string> } | null;
export declare function build(dist: string): { files: number; pages: SitePage[]; stops: string[] };
export declare function legalSections(markdown: string): { privacy: string[]; terms: string[] };
export declare function repeatsPhrase(text: string, n?: number, max?: number): boolean;
export declare function quotableAnswer(claims: string[], tails: string[], lang?: string): string | null;
export declare function questionGate(html: string): string[];
export declare function comparePublished(): boolean;
export declare const COMPARE_PRE: string;
export declare function compareSlug(app: { slug: string }): string;
export declare function compareRows(app: any): { key: string; h: string; kmp: string; them: { text: string; url: string; read: string } }[];
export declare function llmsFull(pages: SitePage[], files: Record<string, string>): string;
export declare function questionHub(add: (page: { html: string; updated?: string }) => void, files: Record<string, string>, pages: { path: string; file: string; index: boolean }[], hubs: unknown): void;
