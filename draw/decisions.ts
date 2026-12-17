import { readFileSync } from 'node:fs';

/*
 * The decision records each public repository holds, which the stats band and the README count.
 * The count is fetched by `npm run decisions` and kept in decisions.json beside this file, so the
 * drawings and their tests read it with no network, and a new record shows as a change to review.
 */

/** The account whose public repositories are counted. */
export const owner = 'jasonsdevspace';

/** The folder each repository keeps its records in. */
export const folder = 'docs/decisions';

/** A record's file name: a four-digit number, a title, and Markdown. */
export const isRecord = (name: string): boolean => /^\d{4}-.+\.md$/.test(name);

/** The count of records each repository holds, by repository name. */
export interface Decisions {
    readonly repositories: Readonly<Record<string, number>>;
}

export const decisionsFile = new URL('decisions.json', import.meta.url);

export const readDecisions = (): Decisions =>
    JSON.parse(readFileSync(decisionsFile, 'utf8')) as Decisions;

/** Every record across the repositories. */
export const totalOf = (decisions: Decisions): number =>
    Object.values(decisions.repositories).reduce((sum, count) => sum + count, 0);
