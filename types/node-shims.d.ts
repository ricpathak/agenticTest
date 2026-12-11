declare const process: { argv: string[]; exitCode?: number; cwd(): string; env: Record<string,string|undefined> };
declare const __dirname: string;
declare function require(name: string): any;
declare const module: { exports: unknown };
declare module 'node:fs' { export function readFileSync(path: string, encoding: string): string; export function writeFileSync(path: string, data: string): void; export function mkdirSync(path: string, opts?: {recursive?:boolean}): void; }
declare module 'node:path' { export function join(...parts: string[]): string; export function resolve(...parts: string[]): string; export function dirname(path: string): string; }
declare module 'node:assert/strict' { const assert: any; export default assert; }
declare module 'node:test' { const test: any; export default test; }
