import { writeFileSync } from 'node:fs';

import { decisionsFile, folder, isRecord, owner } from './decisions.ts';

/*
 * Counts the decision records in every public repository of the account, from GitHub's API, and
 * writes the counts to decisions.json. A repository with no records folder is left out. A token in
 * GH_TOKEN or GITHUB_TOKEN is sent when one is set, and the few requests fit the limit without.
 *
 * Usage: npm run decisions, then npm run draw.
 */

const token = process.env['GH_TOKEN'] ?? process.env['GITHUB_TOKEN'];

const get = async (path: string): Promise<Response> =>
    fetch(`https://api.github.com${path}`, {
        headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'profile-drawings',
            ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
        },
    });

const json = async (path: string): Promise<unknown> => {
    const response = await get(path);
    if (!response.ok) throw new Error(`${path} answered ${response.status}`);
    return response.json();
};

interface Repository {
    readonly name: string;
    readonly private: boolean;
    readonly fork: boolean;
    readonly archived: boolean;
}

const repositories = (await json(`/users/${owner}/repos?type=owner&per_page=100`)) as Repository[];
const counts: Record<string, number> = {};
for (const repository of repositories
    .filter((each) => !each.private && !each.fork && !each.archived)
    .map((each) => each.name)
    .sort()) {
    const response = await get(`/repos/${owner}/${repository}/contents/${folder}`);
    if (response.status === 404) continue;
    if (!response.ok) throw new Error(`${repository} answered ${response.status}`);
    const entries = (await response.json()) as { name: string; type: string }[];
    const records = entries.filter((entry) => entry.type === 'file' && isRecord(entry.name)).length;
    if (records > 0) counts[repository] = records;
}

writeFileSync(decisionsFile, `${JSON.stringify({ repositories: counts }, null, 4)}\n`);
console.log(
    Object.entries(counts)
        .map(([name, count]) => `${name}: ${count}`)
        .join('\n')
);
