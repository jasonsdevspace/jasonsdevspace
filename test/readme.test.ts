import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, describe, expect, it } from 'vitest';

import {
    imagesFromOutside,
    imagesOverBudget,
    imagesWithoutAlt,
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

    it('has the screenshots the byte budget holds', () => {
        expect(localFilesNamed(readme)).toEqual(
            expect.arrayContaining(
                ['shelflens', 'design-kit', 'gametabletally'].flatMap((site) => [
                    `assets/${site}-light.webp`,
                    `assets/${site}-dark.webp`,
                ])
            )
        );
    });

    it('keeps every screenshot within its byte budget', () => {
        expect(imagesOverBudget(readme, root, SCREENSHOT_BUDGET)).toEqual([]);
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
    afterAll(() => rmSync(folder, { recursive: true, force: true }));

    it('passes a screenshot at its budget', () => {
        expect(imagesOverBudget('<img alt="A" src="assets/at.webp">', folder, budget)).toEqual([]);
    });

    it.each([
        ['an image', '<img alt="A" src="assets/over.webp">', 'assets/over.webp'],
        [
            'a dark source',
            '<source media="(prefers-color-scheme: dark)" srcset="assets/over.webp">',
            'assets/over.webp',
        ],
        ['a Markdown image', '![A](/assets/over.png)', 'assets/over.png'],
    ])('fails %s over its budget', (_, text, path) => {
        expect(imagesOverBudget(text, folder, budget)).toEqual([
            `over the budget of ${budget} bytes: ${path} is ${budget + 1} bytes`,
        ]);
    });

    it('passes over drawings, missing files and images from outside', () => {
        const text = [
            '<img alt="A" src="assets/drawing.svg">',
            '<img alt="B" src="assets/gone.webp">',
            '<img alt="C" src="https://example.com/over.webp">',
        ].join('\n');
        expect(imagesOverBudget(text, folder, budget)).toEqual([]);
    });
});
