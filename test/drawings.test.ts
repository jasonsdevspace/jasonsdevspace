import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { contrast, over } from '../draw/color.ts';
import { readDecisions, totalOf } from '../draw/decisions.ts';
import { drawImages, type Image } from '../draw/images.ts';
import { readKit, themeFrom } from '../draw/tokens.ts';
import {
    altFor,
    altProblems,
    decisionFigures,
    drift,
    groundsOf,
    labelsOutside,
    lastFrameAt,
    lowContrast,
    lowTextContrast,
    motionProblems,
    phoneImageWidth,
    smallLabels,
    solidGrounds,
} from './drawings.js';

/*
 * The profile's drawings, held to the script that draws them from the kit's tokens: every
 * committed image is exactly what the script draws today, every line and label reads on each of
 * GitHub's grounds, every label is large enough on a phone, the motion plays once and holds, and
 * the decisions figure is the counted one wherever the README gives it. Each check is also run on
 * a broken copy, so a check that passes everything fails here first.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const kit = readKit();
const theme = themeFrom(kit);
const images = drawImages(kit);
const decisions = totalOf(readDecisions());

/** The kit's resolver file with one theme color changed, as a new kit release might change it. */
const withKitColor = (scheme: 'light' | 'dark', role: string, hex: string): unknown => {
    const copy = structuredClone(kit) as {
        modifiers: {
            theme: {
                contexts: Record<string, { dk: Record<string, { $value: { hex: string } }> }[]>;
            };
        };
    };
    const token = copy.modifiers.theme.contexts[scheme]?.[0]?.dk[role];
    if (!token) throw new Error(`the kit has no ${role}`);
    token.$value.hex = hex;
    return copy;
};

const byFile = (file: string): Image => {
    const image = images.find((each) => each.file === file);
    if (!image) throw new Error(`no drawing of ${file}`);
    return image;
};

describe('the committed drawings', () => {
    it('draws the header, stats, timeline and race in light and dark', () => {
        expect(images.map((image) => image.file).sort()).toEqual(
            ['header', 'race', 'stats', 'timeline']
                .flatMap((name) => [`assets/${name}-dark.svg`, `assets/${name}-light.svg`])
                .sort()
        );
    });

    it('match what the script draws from the kit today', () => {
        expect(drift(images, root)).toEqual([]);
    });

    it('fail the drift check when one kit color changes, naming the command to redraw', () => {
        const changed = drawImages(withKitColor('dark', 'line', '#3b3a3a'));
        const problems = drift(changed, root);
        expect(problems.length).toBeGreaterThan(0);
        expect(problems.every((problem) => problem.includes('npm run draw'))).toBe(true);
        expect(problems).toContain(
            'assets/header-dark.svg is not what the drawing script draws, so run `npm run draw` and commit the result'
        );
    });

    it('fail the drift check when the count of decisions changes', () => {
        const changed = drawImages(kit, { repositories: { counted: decisions + 1 } });
        expect(drift(changed, root)).toEqual([
            'assets/stats-light.svg is not what the drawing script draws, so run `npm run draw` and commit the result',
            'assets/stats-dark.svg is not what the drawing script draws, so run `npm run draw` and commit the result',
        ]);
    });
});

describe.each(images)('$file', (image) => {
    const palette = theme[image.scheme];

    it('draws every meaningful line and shape at 3 to 1 or more on its grounds', () => {
        expect(lowContrast(image.svg, palette, groundsOf[image.scheme])).toEqual([]);
    });

    it('sets every label at 4.5 to 1 or more on its grounds', () => {
        expect(lowTextContrast(image, palette)).toEqual([]);
    });

    it('sets every label at 12 pixels or more on a 390 pixel wide phone', () => {
        expect(smallLabels(image)).toEqual([]);
    });

    it('keeps every label inside the image', () => {
        expect(labelsOutside(image)).toEqual([]);
    });

    it('plays its motion once, holds the last frame and stands still under reduced motion', () => {
        expect(motionProblems(image.svg)).toEqual([]);
        expect(lastFrameAt(image.svg)).toBeLessThanOrEqual(image.name === 'timeline' ? 2500 : 5000);
    });

    it('draws on a transparent background with no text left to a font', () => {
        expect(solidGrounds(image.svg)).toEqual([]);
        expect(image.svg).not.toMatch(/<text\b/);
    });

    it('carries the alt text the README gives it as its title', () => {
        expect(altFor(readme, `assets/${image.name}-light.svg`)).toBe(image.title);
    });
});

describe('the README', () => {
    it('gives the counted figure of decisions wherever it gives one', () => {
        expect(decisionFigures(readme, decisions)).toEqual([]);
        expect(readme).toMatch(new RegExp(`alt="[^"]*\\b${decisions} decisions written down`));
    });

    it('shows the timeline right under the stats band, after its heading and line', () => {
        expect(readme).toMatch(
            /srcset="assets\/stats-dark\.svg">\n<img [^\n]*>\n<\/picture><\/p>\n\n### From engineer to manager, still in the code\n\n[^\n<]+\n\n<p><picture>\n<source media="\(prefers-color-scheme: dark\)" srcset="assets\/timeline-dark\.svg">/
        );
    });

    it('describes the timeline in one sentence under 150 characters', () => {
        expect(altProblems(altFor(readme, 'assets/timeline-light.svg'))).toEqual([]);
    });
});

describe('the contrast check', () => {
    const palette = theme.dark;

    it('fails a meaningful line in the line color only when it is not the line color', () => {
        expect(
            lowContrast(`<path stroke="${palette.line}" d="M0 0H1"/>`, palette, groundsOf.dark)
        ).toEqual([]);
        expect(
            lowContrast('<path stroke="#30363d" d="M0 0H1"/>', palette, groundsOf.dark)
        ).toHaveLength(3);
    });

    it('lays a faded line over the ground before it measures', () => {
        expect(
            lowContrast(
                `<path stroke="${palette.fg}" stroke-opacity="0.2" d="M0 0H1"/>`,
                palette,
                groundsOf.dark
            )
        ).toHaveLength(3);
        expect(
            lowContrast(
                `<path stroke="${palette.fg}" stroke-opacity="0.5" d="M0 0H1"/>`,
                palette,
                groundsOf.dark
            )
        ).toEqual([]);
    });

    it('holds text on the accent to the accent', () => {
        expect(
            lowContrast(
                `<path fill="${palette['on-accent']}" d="M0 0H1"/>`,
                palette,
                groundsOf.dark
            )
        ).toEqual([]);
        expect(
            lowContrast(
                `<path fill="${palette['on-accent']}" d="M0 0H1"/>`,
                { ...palette, accent: '#202020' },
                groundsOf.dark
            )
        ).toHaveLength(1);
    });

    it('fails a label in a color too faint for text', () => {
        const image = byFile('assets/timeline-dark.svg');
        const faint = { ...image, labels: [{ ...image.labels[0]!, color: '#6e6e6e' }] };
        expect(lowTextContrast(faint, palette)).toHaveLength(3);
    });
});

describe('the label size check', () => {
    const header = byFile('assets/header-light.svg');
    const phoneLabel = { ...header.labels.find((label) => label.layout === 'phone')! };

    it('holds a phone label that carries meaning to 14 pixels at 308 wide', () => {
        expect(phoneImageWidth).toBe(308);
        const at = (size: number) =>
            smallLabels({ ...header, labels: [{ ...phoneLabel, kind: 'meaning', size }] });
        expect(at(36)).toHaveLength(1);
        expect(at(36.4)).toEqual([]);
    });

    it('holds a marker to 12 pixels at 308 wide', () => {
        const at = (size: number) =>
            smallLabels({ ...header, labels: [{ ...phoneLabel, kind: 'marker', size }] });
        expect(at(31)).toHaveLength(1);
        expect(at(31.2)).toEqual([]);
    });

    it('reads an image with one layout at the width it is drawn at', () => {
        const image = byFile('assets/race-light.svg');
        const small = {
            ...image,
            labels: [{ ...image.labels[0]!, kind: 'meaning' as const, size: 18 }],
        };
        expect(smallLabels(small)).toHaveLength(1);
    });

    it('passes over a wide label a phone never shows', () => {
        expect(header.labels.some((label) => label.layout === 'wide' && label.size < 12)).toBe(
            true
        );
        expect(smallLabels(header)).toEqual([]);
    });

    it('tags only the end markers and step numbers as markers', () => {
        const markers = images.flatMap((image) =>
            image.labels.filter((label) => label.kind === 'marker').map((label) => label.text)
        );
        expect([...new Set(markers)].sort()).toEqual(['1', '2', '20+ years ago', '3', '4', 'now']);
    });
});

describe('the edge check', () => {
    it('fails a label that runs past a side, the top or the bottom', () => {
        const image = byFile('assets/timeline-light.svg');
        const label = image.labels[0]!;
        for (const moved of [
            { ...label, left: -1 },
            { ...label, right: image.width + 1 },
            { ...label, top: -1 },
            { ...label, bottom: image.height + 1 },
        ])
            expect(labelsOutside({ ...image, labels: [moved] })).toHaveLength(1);
    });
});

describe('the race', () => {
    it.each(['light', 'dark'] as const)(
        'edges each state box in a meaningful color that reads on the band in %s',
        (scheme) => {
            const image = byFile(`assets/race-${scheme}.svg`);
            const palette = theme[scheme];
            const boxes = [...image.svg.matchAll(/<rect\b[^>]*fill="none"[^>]*>/g)].map(
                (match) => match[0]
            );
            expect(boxes.length).toBeGreaterThan(0);
            for (const box of boxes) {
                expect(box).not.toContain(`stroke="${palette.line}"`);
                const opacity = Number(/stroke-opacity="([\d.]+)"/.exec(box)?.[1] ?? 1);
                const stroke = /stroke="(#[\da-f]{6})"/.exec(box)?.[1] ?? '';
                for (const ground of groundsOf[scheme]) {
                    const band = over(palette.line, ground, 0.5);
                    for (const behind of [ground, band])
                        expect(
                            contrast(over(stroke, behind, opacity), behind)
                        ).toBeGreaterThanOrEqual(3);
                }
            }
        }
    );
});

describe('the race boxes', () => {
    it('hold each label inside its box with room at both ends', () => {
        const image = byFile('assets/race-light.svg');
        const boxes = [...image.svg.matchAll(/<rect\b[^>]*fill="none"[^>]*>/g)].map((match) => {
            const number = (name: string) =>
                Number(new RegExp(`\\s${name}="([\\d.]+)"`).exec(match[0])?.[1]);
            return {
                x: number('x'),
                y: number('y'),
                width: number('width'),
                height: number('height'),
            };
        });
        expect(boxes.length).toBeGreaterThan(0);
        for (const box of boxes) {
            const inside = image.labels.filter(
                (label) =>
                    label.top >= box.y &&
                    label.bottom <= box.y + box.height &&
                    label.right > box.x &&
                    label.left < box.x + box.width
            );
            expect(inside).toHaveLength(1);
            expect(inside[0]!.left).toBeGreaterThanOrEqual(box.x + 8);
            expect(inside[0]!.right).toBeLessThanOrEqual(box.x + box.width - 8);
        }
    });
});

describe('the motion check', () => {
    it('fails a loop, a missing reduced motion rule and a frame that is not held', () => {
        expect(motionProblems('<style>.a{animation:x 1s infinite backwards}</style>')).toHaveLength(
            2
        );
        expect(
            motionProblems(
                '<style>.a{animation:x 1s forwards}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>'
            )
        ).toHaveLength(1);
    });

    it('reads a delay from the rule or from the element', () => {
        const style = '<style>.a{animation:x 300ms ease 200ms backwards}</style>';
        expect(lastFrameAt(`${style}<g class="a"/>`)).toBe(500);
        expect(lastFrameAt(`${style}<g class="a" style="animation-delay:2900ms"/>`)).toBe(3200);
        expect(
            lastFrameAt(
                `${style}<g class="a" style="animation-duration:900ms;animation-delay:2900ms"/>`
            )
        ).toBe(3800);
    });
});

describe('the README checks', () => {
    it('fail a figure of decisions that is not the count', () => {
        expect(decisionFigures('89 decisions written down', 90)).toEqual([
            '89 decisions, where the records count 90',
        ]);
        expect(decisionFigures('no figure here', 90)).toEqual(['no figure of decisions']);
    });

    it('fail an alt text of more than one sentence or 150 characters', () => {
        expect(altProblems('A timeline. It runs to now.')).toEqual(['more than one sentence']);
        expect(altProblems('a'.repeat(150))).toHaveLength(1);
        expect(altProblems(undefined)).toEqual(['no alt text']);
        expect(altProblems('A timeline from 20+ years ago to now')).toEqual([]);
    });
});
