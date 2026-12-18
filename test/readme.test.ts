import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, describe, expect, it } from 'vitest';

import { projectPage, projects, projectTitle } from '../draw/projects.ts';
import {
    imagesFromOutside,
    imagesOverBudget,
    imagesWithoutAlt,
    linkedPicturesOf,
    localFilesNamed,
    missingFiles,
    picturesOf,
    picturesWithoutThemes,
    referenceImages,
    SCREENSHOT_BUDGET,
} from './readme.js';

/*
 * The profile README as GitHub draws it: every image described for a reader who cannot see it,
 * every picture in both of GitHub's themes, every file it names held here, and every image drawn
 * from the repository, so nothing outside it can change or track the page. Each check is also run
 * on a broken copy, so a check that passes everything fails here first.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

/** A picture with its dark source and its light fallback, as the README writes one. */
const picture = (inner: string): string => `<picture>\n${inner}\n</picture>`;
const dark = '<source media="(prefers-color-scheme: dark)" srcset="assets/header-dark.svg">';
const light = '<img alt="The header" src="assets/header-light.svg" width="100%">';

/** A table, each row in a body of its own, for the checks that read inside a cell. */
const grid = (first: string, second: string): string =>
    `<table>\n<tbody>\n${first}\n</tbody>\n<tbody>\n${second}\n</tbody>\n</table>`;
const row = (cell: string): string => `<tr>\n<td width="50%">\n${cell}\n</td>\n</tr>`;

describe('README.md', () => {
    it('has the pictures the checks read', () => {
        expect(picturesOf(readme).length).toBeGreaterThan(0);
        expect(localFilesNamed(readme)).toContain('assets/header-dark.svg');
    });

    it('gives every image alt text', () => {
        expect(imagesWithoutAlt(readme)).toEqual([]);
    });

    it('gives every picture a dark source and a light fallback', () => {
        expect(picturesWithoutThemes(readme)).toEqual([]);
    });

    it('names only files the repository holds', () => {
        expect(missingFiles(readme, root)).toEqual([]);
    });

    it('draws no image from outside the repository', () => {
        expect(imagesFromOutside(readme)).toEqual([]);
    });

    it('writes every image inline, where the checks read it', () => {
        expect(referenceImages(readme)).toEqual([]);
    });

    it('has the project cards the byte budget holds, each carrying its screenshot', () => {
        const cards = projects.flatMap(({ name }) => [
            `assets/project-${name}-light.svg`,
            `assets/project-${name}-dark.svg`,
        ]);
        expect(localFilesNamed(readme)).toEqual(expect.arrayContaining(cards));
        for (const card of cards)
            expect(readFileSync(join(root, card), 'utf8')).toMatch(
                /<image\b[^>]*\shref="data:image\/webp;base64,/
            );
    });

    it('keeps every image holding a screenshot within its byte budget', () => {
        expect(imagesOverBudget(readme, root, SCREENSHOT_BUDGET)).toEqual([]);
    });

    it('sets no table, so no card is read as a cell or shaded as a row', () => {
        expect(readme).not.toMatch(/<table\b/i);
    });
});

describe('the Projects section', () => {
    const section = /## Projects\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? '';
    const linked = linkedPicturesOf(section);

    it('says as text where each card goes', () => {
        expect(section).toContain(
            "Each card opens the project's page, with its live demo, its code and the decisions behind it."
        );
    });

    it('links each card to its project page, in both themes, with its title as alt text', () => {
        expect(linked).toEqual(
            projects.map((project) => ({
                href: projectPage(project),
                dark: `assets/project-${project.name}-dark.svg`,
                light: `assets/project-${project.name}-light.svg`,
                alt: projectTitle(project),
                width: '380',
            }))
        );
        expect(linked.map(({ href }) => href)).toEqual([
            'https://jasonsdevspace.com/projects/design-kit/',
            'https://jasonsdevspace.com/projects/gametabletally/',
            'https://jasonsdevspace.com/projects/shelflens/',
            'https://jasonsdevspace.com/projects/inventory-reservations/',
        ]);
        expect(picturesWithoutThemes(section)).toEqual([]);
        expect(missingFiles(section, root)).toEqual([]);
    });

    it('links straight to the code of each project', () => {
        for (const { name, title } of projects)
            expect(section.replace(/\s+/g, ' ')).toContain(
                `[${title}](https://github.com/jasonsdevspace/${name})`
            );
    });

    it('sets the four cards in one paragraph, each link on one line, a space between them', () => {
        const paragraphs = [...section.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
        expect(paragraphs).toHaveLength(1);
        const links = paragraphs[0]?.split(/(?<=<\/a>) (?=<a )/) ?? [];
        expect(links).toHaveLength(projects.length);
        for (const link of links) expect(link).toMatch(/^<a [^\n]*<\/a>$/);
    });

    it('carries no other picture, heading or list', () => {
        expect(picturesOf(section)).toHaveLength(projects.length);
        expect(section).not.toMatch(/^#{3,} |^\d+\. |^[-*] /m);
    });
});

describe('the help section', () => {
    const section = /## How I can help your team\n([\s\S]*?)\n## /.exec(readme)?.[1] ?? '';
    const linked = linkedPicturesOf(section);

    it('links each drawn card and pill to its page, in both themes, with alt text', () => {
        expect(linked.map(({ href, dark, light }) => ({ href, dark, light }))).toEqual(
            [
                ['card-lead', 'https://jasonsdevspace.com/how-i-work/'],
                ['card-build', 'https://jasonsdevspace.com/projects/'],
                ['pill-site', 'https://jasonsdevspace.com/'],
                ['pill-career', 'https://jasonsdevspace.com/career/'],
            ].map(([name, href]) => ({
                href,
                dark: `assets/${name}-dark.svg`,
                light: `assets/${name}-light.svg`,
            }))
        );
        for (const picture of linked) expect(picture.alt).toMatch(/\. Opens .+\.$/);
        expect(missingFiles(section, root)).toEqual([]);
    });

    it('sets the two cards in one paragraph, side by side, each link on one line', () => {
        const cards = /<p>(<a [^\n]*card-lead[^\n]*)<\/p>/.exec(section)?.[1] ?? '';
        expect(cards).toContain('assets/card-build-light.svg');
        expect(cards).toMatch(/<\/a> <a /);
    });

    it('keeps the call to action as text, with the email as a link, outside any quote', () => {
        expect(section).toContain(
            "**Think I'd be a good addition to your team?** Email\n[jasonsdevspace@gmail.com](mailto:jasonsdevspace@gmail.com)."
        );
        expect(section).not.toMatch(/^>/m);
    });

    it('carries the years under the timeline heading as text', () => {
        expect(readme.replace(/\s+/g, ' ')).toContain(
            "## From engineer to manager, still in the code I've built software for more than 20 years, more than 10 of them as a lead or a manager, without stepping away from building."
        );
    });
});

describe('the order of the page', () => {
    it('puts what a visitor came for before the career timeline', () => {
        expect([...readme.matchAll(/^## (.+)$/gm)].map((match) => match[1])).toEqual([
            'How I can help your team',
            'Projects',
            'From engineer to manager, still in the code',
            'What I work with',
            'How I work',
        ]);
    });
});

describe('the linked picture check', () => {
    it('reads a picture that is the whole of a link, on one line or across lines', () => {
        const inner = picture(`${dark}\n${light}`);
        expect(linkedPicturesOf(`<p><a href="https://example.com/">\n${inner}\n</a></p>`)).toEqual([
            {
                href: 'https://example.com/',
                dark: 'assets/header-dark.svg',
                light: 'assets/header-light.svg',
                alt: 'The header',
                width: '100%',
            },
        ]);
    });

    it('passes over a picture outside a link, or a link that holds more than it', () => {
        const inner = picture(`${dark}\n${light}`);
        expect(linkedPicturesOf(inner)).toEqual([]);
        expect(linkedPicturesOf(`<a href="https://example.com/">More ${inner}</a>`)).toEqual([]);
        expect(linkedPicturesOf(`\`<a href="x">${inner}</a>\``)).toEqual([]);
    });
});

describe('the alt text check', () => {
    it('passes an image with alt text', () => {
        expect(imagesWithoutAlt(picture(`${dark}\n${light}`))).toEqual([]);
        expect(imagesWithoutAlt('![The header](assets/header-light.svg)')).toEqual([]);
    });

    it.each([
        ['no alt', '<img src="assets/header-light.svg">'],
        ['an empty alt', '<img alt="" src="assets/header-light.svg">'],
        ['a blank alt', '<img alt=\'  \' src="assets/header-light.svg">'],
        ['a bare alt', '<img alt src="assets/header-light.svg">'],
        ['alt in another attribute', '<img data-alt="The header" src="assets/header-light.svg">'],
        ['a Markdown image with none', '![](assets/header-light.svg)'],
    ])('fails an image with %s', (_, image) => {
        expect(imagesWithoutAlt(image)).toHaveLength(1);
    });

    it('fails an image with none inside a table cell or a details block', () => {
        const bare = '<img src="assets/header-light.svg">';
        expect(imagesWithoutAlt(grid(row(bare), row('Text')))).toEqual([`no alt text: ${bare}`]);
        expect(
            imagesWithoutAlt(`<details>\n<summary>More</summary>\n\n${bare}\n\n</details>`)
        ).toEqual([`no alt text: ${bare}`]);
    });

    it('fails an image with none inside a picture', () => {
        expect(imagesWithoutAlt(picture(`${dark}\n<img src="assets/header-light.svg">`))).toEqual([
            'no alt text: <img src="assets/header-light.svg">',
        ]);
    });

    it('passes over an image shown as code', () => {
        expect(imagesWithoutAlt('```html\n<img src="a.svg">\n```\n\n`<img src="b.svg">`')).toEqual(
            []
        );
    });

    it('reads past a stray backtick into the next paragraph', () => {
        expect(
            imagesWithoutAlt('A stray ` backtick.\n\n<img src="a.svg">\n\nThen `code`.')
        ).toEqual(['no alt text: <img src="a.svg">']);
    });

    it('reads past a comment opener shown as code', () => {
        expect(
            imagesWithoutAlt('Open one with `<!--`.\n\n<img src="a.svg">\n\n<!-- a note -->')
        ).toEqual(['no alt text: <img src="a.svg">']);
    });
});

describe('the reference image check', () => {
    it('passes inline images and pictures', () => {
        expect(
            referenceImages(`![A](assets/header-light.svg)\n\n${picture(`${dark}\n${light}`)}`)
        ).toEqual([]);
    });

    it.each([
        ['with no alt text', '![][logo]\n\n[logo]: assets/header-light.svg', '![][logo]'],
        ['with alt text', '![A][logo]\n\n[logo]: assets/header-light.svg', '![A][logo]'],
        ['in the shortcut form', '![logo]\n\n[logo]: assets/header-light.svg', '![logo]'],
    ])('fails a reference-style image %s', (_, text, image) => {
        expect(referenceImages(text)).toEqual([
            `a reference-style image, which the checks cannot read, so write it inline: ${image}`,
        ]);
    });
});

describe('the picture check', () => {
    it('passes a picture with a dark source and a light fallback', () => {
        expect(picturesWithoutThemes(picture(`${dark}\n${light}`))).toEqual([]);
    });

    it('fails a picture with no dark source', () => {
        expect(picturesWithoutThemes(picture(light))).toEqual([`no dark source: ${light}`]);
    });

    it('fails a picture whose only source is for the light theme', () => {
        const lightSource =
            '<source media="(prefers-color-scheme: light)" srcset="assets/header-light.svg">';
        expect(picturesWithoutThemes(picture(`${lightSource}\n${light}`))).toHaveLength(1);
    });

    it('fails a dark source with no image set', () => {
        const empty = '<source media="(prefers-color-scheme: dark)" srcset="">';
        expect(picturesWithoutThemes(picture(`${empty}\n${light}`))).toHaveLength(1);
    });

    it('fails a picture with no light fallback', () => {
        expect(picturesWithoutThemes(picture(dark))).toEqual([`no light fallback: ${dark}`]);
    });

    it('reads a linked picture in a table cell or a details block', () => {
        const linked = `<a href="https://example.com/">${picture(dark)}</a>`;
        const problem = [`no light fallback: ${dark}`];
        expect(picturesWithoutThemes(grid(row('Text'), row(linked)))).toEqual(problem);
        expect(
            picturesWithoutThemes(`<details>\n<summary>More</summary>\n\n${linked}\n\n</details>`)
        ).toEqual(problem);
        expect(picturesWithoutThemes(grid(row(picture(`${dark}\n${light}`)), row('Text')))).toEqual(
            []
        );
    });

    it('fails a picture whose fallback is the dark image', () => {
        const darkFallback = '<img alt="The header" src="assets/header-dark.svg">';
        expect(picturesWithoutThemes(picture(`${dark}\n${darkFallback}`))).toHaveLength(1);
    });
});

describe('the file check', () => {
    it('passes files the repository holds', () => {
        expect(missingFiles(`${picture(`${dark}\n${light}`)}\n\n[License](LICENSE)`, root)).toEqual(
            []
        );
    });

    it('fails an image, a source or a link to a file the repository lacks', () => {
        const text = [
            '<img alt="A" src="assets/gone.svg">',
            '<source media="(prefers-color-scheme: dark)" srcset="assets/gone-dark.svg 2x">',
            '![B](/assets/gone.png)',
            '[Notes](docs/gone.md#top)',
            '<a href="gone.html">Gone</a>',
        ].join('\n');
        expect(missingFiles(text, root)).toEqual([
            'no such file: assets/gone.svg',
            'no such file: assets/gone-dark.svg',
            'no such file: assets/gone.png',
            'no such file: docs/gone.md',
            'no such file: gone.html',
        ]);
    });

    it('checks both the image and the link of a linked image', () => {
        const text = '[![A](assets/header-light.svg)](docs/gone.md)';
        expect(localFilesNamed(text)).toEqual(['assets/header-light.svg', 'docs/gone.md']);
        expect(missingFiles(text, root)).toEqual(['no such file: docs/gone.md']);
    });

    it('passes over addresses outside the repository and links within the page', () => {
        expect(
            localFilesNamed(
                '[Site](https://jasonsdevspace.com/) [Mail](mailto:a@b.c) [Up](#how-i-work)'
            )
        ).toEqual([]);
    });
});

describe('the outside image check', () => {
    it('passes images from the repository', () => {
        expect(imagesFromOutside(picture(`${dark}\n${light}`))).toEqual([]);
    });

    it.each([
        ['an image over https', '<img alt="A" src="https://example.com/a.svg">'],
        ['an image over http', '<img alt="A" src="http://example.com/a.svg">'],
        ['an image without its scheme', '<img alt="A" src="//example.com/a.svg">'],
        [
            'a dark source',
            '<source media="(prefers-color-scheme: dark)" srcset="https://example.com/a.svg">',
        ],
        ['a Markdown image', '![A](https://example.com/a.svg)'],
    ])('fails %s', (_, image) => {
        expect(imagesFromOutside(image)).toHaveLength(1);
    });
});

describe('the byte budget check', () => {
    const budget = 100;
    const folder = mkdtempSync(join(tmpdir(), 'readme-budget-'));
    mkdirSync(join(folder, 'assets'));
    const file = (name: string, bytes: number) =>
        writeFileSync(join(folder, 'assets', name), Buffer.alloc(bytes));
    file('at.webp', budget);
    file('over.webp', budget + 1);
    file('over.png', budget + 1);
    file('drawing.svg', budget + 1);
    const card = (name: string, bytes: number) => {
        const head = '<svg><image href="data:image/webp;base64,';
        const tail = '"/></svg>';
        writeFileSync(
            join(folder, 'assets', name),
            `${head}${'A'.repeat(bytes - head.length - tail.length)}${tail}`
        );
    };
    card('card-at.svg', budget);
    card('card-over.svg', budget + 1);
    afterAll(() => rmSync(folder, { recursive: true, force: true }));

    it('passes a screenshot and a drawing that carries one at the budget', () => {
        expect(imagesOverBudget('<img alt="A" src="assets/at.webp">', folder, budget)).toEqual([]);
        expect(imagesOverBudget('<img alt="A" src="assets/card-at.svg">', folder, budget)).toEqual(
            []
        );
    });

    it.each([
        ['an image', '<img alt="A" src="assets/over.webp">', 'assets/over.webp'],
        [
            'a dark source',
            '<source media="(prefers-color-scheme: dark)" srcset="assets/over.webp">',
            'assets/over.webp',
        ],
        ['a Markdown image', '![A](/assets/over.png)', 'assets/over.png'],
        [
            'a drawing that carries a screenshot',
            '<img alt="A" src="assets/card-over.svg">',
            'assets/card-over.svg',
        ],
        [
            'the dark source of a drawing that carries a screenshot',
            '<source media="(prefers-color-scheme: dark)" srcset="assets/card-over.svg">',
            'assets/card-over.svg',
        ],
    ])('fails %s over its budget', (_, text, path) => {
        expect(imagesOverBudget(text, folder, budget)).toEqual([
            `over the budget of ${budget} bytes: ${path} is ${budget + 1} bytes`,
        ]);
    });

    it('passes over drawings without a screenshot, missing files and images from outside', () => {
        const text = [
            '<img alt="A" src="assets/drawing.svg">',
            '<img alt="B" src="assets/gone.webp">',
            '<img alt="C" src="https://example.com/over.webp">',
        ].join('\n');
        expect(imagesOverBudget(text, folder, budget)).toEqual([]);
    });
});
