import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { cards, cardTitle, pills } from '../draw/cards.ts';
import { inkEndOf, reachOf, shape } from '../draw/fonts.ts';
import { drawImages, type Image } from '../draw/images.ts';
import { projects, projectTitle } from '../draw/projects.ts';
import { infinity } from '../draw/stats.ts';
import { readKit, themeFrom } from '../draw/tokens.ts';
import {
    altFor,
    altProblems,
    drift,
    groundsOf,
    labelsOutside,
    lastFrameAt,
    lowContrast,
    lowTextContrast,
    motionProblems,
    phoneImageWidth,
    smallLabels,
    smallWideLabels,
    solidGrounds,
} from './drawings.js';

/*
 * The profile's drawings, held to the script that draws them from the kit's tokens: every
 * committed image is exactly what the script draws today, every line and label reads on each of
 * GitHub's grounds, every label is large enough on a phone, the motion plays once and holds, and
 * each image's alt text is its title. Each check is also run on a broken copy, so a check that
 * passes everything fails here first.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const kit = readKit();
const theme = themeFrom(kit);
const images = drawImages(kit);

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
    if (!token) throw new Error(`design-kit has no ${role}`);
    token.$value.hex = hex;
    return copy;
};

const byFile = (file: string): Image => {
    const image = images.find((each) => each.file === file);
    if (!image) throw new Error(`no drawing of ${file}`);
    return image;
};

describe('the committed drawings', () => {
    it('draws the header, stats, timeline, help cards, pills and project cards in light and dark', () => {
        expect(images.map((image) => image.file).sort()).toEqual(
            [
                'header',
                'stats',
                'timeline',
                'card-lead',
                'card-build',
                'pill-site',
                'pill-career',
                'project-inventory-reservations',
                'project-shelflens',
                'project-design-kit',
                'project-gametabletally',
            ]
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

    it('refuse to draw a character its face has no glyph for, rather than draw an empty box', () => {
        expect(() => shape('a☃', { face: 'sans', size: 16, weight: 400 })).toThrow(
            'The sans face has no glyph for ☃ in "a☃"'
        );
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

    it('sets every wide label at 12 pixels or more at the narrowest width that shows it', () => {
        expect(smallWideLabels(image)).toEqual([]);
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

/** Inter at weight 700 and a size of 100, where the stats band sets its figures. */
const figureSetting = { face: 'sans', size: 100, weight: 700, tabular: true } as const;

/** The width of the upright stem of Inter's "1": its two longest vertical edges, apart. */
const stemOfOne = (): number => {
    const d = shape('1', figureSetting).placed[0]?.glyph.d ?? '';
    const points = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((match) => [
        Number(match[1]),
        Number(match[2]),
    ]);
    const verticals = points
        .flatMap((point, index) => {
            const next = points[index + 1];
            return next && point[0] === next[0]
                ? [{ x: point[0] ?? 0, length: Math.abs((point[1] ?? 0) - (next[1] ?? 0)) }]
                : [];
        })
        .sort((first, second) => second.length - first.length);
    return Math.abs((verticals[0]?.x ?? 0) - (verticals[1]?.x ?? 0));
};

describe('the stats band', () => {
    it('counts the second figure as a lead or manager in both layouts', () => {
        for (const image of images.filter((each) => each.name === 'stats')) {
            const labels = image.labels.filter((label) =>
                label.text.startsWith('years as a lead or manager')
            );
            expect(labels.map((label) => label.layout).sort()).toEqual(['phone', 'wide']);
        }
    });

    it('centers the wide figures and labels between its two rules', () => {
        for (const image of images.filter((each) => each.name === 'stats')) {
            expect(image.svg).toContain(`M0 0.5H800M0 ${image.height - 0.5}H800`);
            const wide = image.labels.filter((label) => label.layout === 'wide');
            const above = Math.min(...wide.map((label) => label.top));
            const below = image.height - Math.max(...wide.map((label) => label.bottom));
            expect(Math.abs(above - below)).toBeLessThanOrEqual(4);
        }
    });
});

describe('the infinity sign', () => {
    it("is drawn to Inter's own measures at weight 700, so it cannot drift from the font", () => {
        expect(infinity.stem).toBeCloseTo(stemOfOne(), 1);
        expect(infinity.height).toBeCloseTo(
            -(shape('1', figureSetting).placed[0]?.glyph.top ?? 0),
            1
        );
        expect(infinity.advance).toBeCloseTo(shape('0', figureSetting).width, 1);
    });

    it('sits on the baseline of what is set beside it, as tall as the figures, in both layouts', () => {
        /** Where a label's baseline is, from how far its text reaches below the baseline. */
        const baselineOf = (label: Image['labels'][number], weight: number): number =>
            label.bottom -
            reachOf(label.text, 0, { face: 'sans', size: label.size, weight }).bottom;
        for (const image of images.filter((each) => each.name === 'stats')) {
            const sign = (layout: string): Image['labels'][number] | undefined =>
                image.labels.find((label) => label.text === '∞' && label.layout === layout);
            const wide = sign('wide');
            const phone = sign('phone');
            const count = image.labels.find(
                (label) => label.text === '20+' && label.layout === 'wide'
            );
            const words = image.labels.find(
                (label) => label.text === 'years as a computer nerd' && label.layout === 'phone'
            );
            expect(wide?.bottom).toBeCloseTo(count ? baselineOf(count, 700) : NaN, 5);
            expect(wide?.size).toBe(count?.size);
            expect(phone?.bottom).toBeCloseTo(words ? baselineOf(words, 400) : NaN, 5);
            for (const label of [wide, phone]) {
                const unit = (label?.size ?? 0) / 100;
                expect((label?.bottom ?? 0) - (label?.top ?? 0)).toBeCloseTo(
                    infinity.height * unit,
                    5
                );
                expect(image.svg).toContain(
                    `stroke-width="${Math.round(infinity.stem * unit * 10) / 10}"`
                );
            }
        }
    });
});

describe('the timeline', () => {
    /** Where a label's baseline is, from how far its text reaches below the baseline. */
    const baselineOf = (
        label: Image['labels'][number],
        face: 'sans' | 'mono',
        weight: number
    ): number => label.bottom - reachOf(label.text, 0, { face, size: label.size, weight }).bottom;

    it.each(['light', 'dark'] as const)(
        'sets "20+ years ago" on the headers\' baseline, clear of "Manager", in %s',
        (scheme) => {
            const image = byFile(`assets/timeline-${scheme}.svg`);
            const label = (text: string): Image['labels'][number] => {
                const found = image.labels.find((each) => each.text === text);
                if (!found) throw new Error(`no label ${text}`);
                return found;
            };
            const caption = label('20+ years ago');
            const headers = ['Engineer', 'Tech lead', 'Manager'].map(label);
            for (const header of headers)
                expect(baselineOf(caption, 'mono', theme.weight.normal)).toBeCloseTo(
                    baselineOf(header, 'sans', theme.weight.strong),
                    5
                );
            expect(caption.left - label('Manager').right).toBeGreaterThanOrEqual(8);
        }
    );
});

describe('the README', () => {
    it('shows the timeline after Projects, right under its heading and line', () => {
        expect(readme).toMatch(
            /\[inventory-reservations\]\([^)]*\)\.\n\n## From engineer to manager, still in the code\n\n(?:[^\n<]+\n)+\n<p><picture>\n<source media="\(prefers-color-scheme: dark\)" srcset="assets\/timeline-dark\.svg">/
        );
    });

    it('describes the timeline in one sentence under 150 characters', () => {
        expect(altProblems(altFor(readme, 'assets/timeline-light.svg'))).toEqual([]);
    });
});

describe('the help cards and pills', () => {
    const helpImages = images.filter((image) => /^(?:card|pill)-/.test(image.name));

    it('draws both cards at one size, so they line up side by side', () => {
        const sizes = images
            .filter((image) => image.name.startsWith('card-'))
            .map((image) => `${image.width} ${image.height}`);
        expect(sizes).toHaveLength(4);
        expect(new Set(sizes).size).toBe(1);
    });

    it('gives each card a title that holds every word drawn on it, in sentence case', () => {
        for (const card of cards) {
            const title = cardTitle(card);
            expect(title).not.toContain(card.label);
            const words = [card.label, card.text, card.link].join(' ').toLowerCase().split(/\s+/);
            for (const word of words) expect(title.toLowerCase()).toContain(word);
        }
        expect(cardTitle(cards[0]!)).toBe(
            'Engineering leader: cross-functional teams of engineers, QA and UX. Hiring, 1:1s, roadmaps and delivery. Opens How I lead.'
        );
    });

    it('gives each pill a title that holds its text and where it goes', () => {
        for (const pill of pills) expect(pill.title.startsWith(`${pill.text}. Opens `)).toBe(true);
    });

    it.each(helpImages.map((image) => [image.file, image] as const))(
        'keeps every label inside the outline of %s with room on each side',
        (_, image) => {
            const rect = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(
                image.svg
            );
            const [x, y, width, height] = (rect?.slice(1) ?? []).map(Number) as [
                number,
                number,
                number,
                number,
            ];
            expect(image.labels.length).toBeGreaterThan(0);
            for (const label of image.labels) {
                expect(label.left).toBeGreaterThanOrEqual(x + 12);
                expect(label.right).toBeLessThanOrEqual(x + width - 12);
                expect(label.top).toBeGreaterThanOrEqual(y + 8);
                expect(label.bottom).toBeLessThanOrEqual(y + height - 8);
            }
        }
    );

    it("rounds each card at the kit's large corner, its outline in line with the text beside it", () => {
        for (const image of images.filter((each) => each.name.startsWith('card-'))) {
            expect(image.svg).toContain(
                `<rect x="0.5" y="0.5" width="${image.width - 13}" height="${image.height - 13}" rx="${theme.radiusLarge}"`
            );
        }
    });

    it('outlines each pill in the control color, clear of the space that keeps two apart', () => {
        for (const image of images.filter((each) => each.name.startsWith('pill-'))) {
            expect(image.height).toBe(44);
            expect(image.svg).toContain(
                `<rect x="0.5" y="0.5" width="${image.width - 8}" height="36" rx="18" fill="none" stroke="${theme[image.scheme].control}"`
            );
        }
    });

    it('sets each card label at 14 pixels or more in a 308 pixel column', () => {
        for (const image of images.filter((each) => each.name.startsWith('card-'))) {
            const label = image.labels[0]!;
            expect(['ENGINEERING LEADER', 'STAFF SOFTWARE ENGINEER']).toContain(label.text);
            expect((label.size * phoneImageWidth) / image.width).toBeGreaterThanOrEqual(14);
        }
    });

    it('sets each arrow the same distance after the last letter of its link', () => {
        const gaps = images
            .filter((image) => image.name.startsWith('card-'))
            .map((image) => {
                const link = image.labels.at(-1)!;
                const start = Number(/<path d="M([\d.]+) /.exec(image.svg)?.[1]);
                const setting = {
                    face: 'sans',
                    size: link.size,
                    weight: theme.weight.medium,
                } as const;
                return Math.round((start - inkEndOf(link.text, link.left, setting)) * 10) / 10;
            });
        expect(gaps[0]).toBeGreaterThan(4);
        for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0]!, 0);
    });

    it('is shown in the README at the width it is drawn at', () => {
        for (const image of helpImages.filter((each) => each.scheme === 'light'))
            expect(readme).toMatch(
                new RegExp(
                    `src="assets/${image.name}-light\\.svg" width="${image.width}"${image.name.startsWith('pill-') ? ` height="${image.height}"` : ''}>`
                )
            );
    });
});

describe('the project cards', () => {
    const projectImages = images.filter((image) => image.name.startsWith('project-'));

    /** The card's outline, the rect drawn from its top left corner. */
    const outlineOf = (image: Image) => {
        const match =
            /<rect x="0\.5" y="0\.5" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fill="none" stroke="(#[\da-f]{6})"/.exec(
                image.svg
            );
        if (!match) throw new Error(`no outline in ${image.file}`);
        return {
            width: Number(match[1]),
            height: Number(match[2]),
            radius: Number(match[3]),
            stroke: match[4],
        };
    };

    it("draws every card at one size, the help cards' width, so each row lines up", () => {
        const sizes = projectImages.map((image) => `${image.width} ${image.height}`);
        expect(sizes).toHaveLength(8);
        expect(new Set(sizes).size).toBe(1);
        expect(projectImages[0]?.width).toBe(byFile('assets/card-lead-light.svg').width);
    });

    it("rounds each card at the kit's large corner in the line color, the gap drawn right and under", () => {
        for (const image of projectImages) {
            const outline = outlineOf(image);
            expect(outline).toEqual({
                width: image.width - 13,
                height: image.height - 13,
                radius: theme.radiusLarge,
                stroke: theme[image.scheme].line,
            });
        }
    });

    it("insets the screenshot 16 in, at 336 by 210, clipped to the kit's small corner", () => {
        for (const image of projectImages) {
            const place = 'x="16" y="16" width="336" height="210"';
            expect(image.svg).toContain(
                `<clipPath id="shot"><rect ${place} rx="${theme.radius}"/></clipPath>`
            );
            expect(image.svg).toMatch(
                new RegExp(
                    `<image href="data:image/webp;base64,[A-Za-z0-9+/=]+" ${place} clip-path="url\\(#shot\\)"`
                )
            );
            const name = image.name.replace(/^project-/, '');
            const shot = readFileSync(
                new URL(`../assets/${name}-${image.scheme}.webp`, import.meta.url)
            );
            expect(image.svg).toContain(shot.toString('base64'));
        }
    });

    it('sets the name in the foreground at 20, the line in muted at 18, and each tag in the foreground at 18', () => {
        for (const image of projectImages) {
            const palette = theme[image.scheme];
            const project = projects.find((each) => `project-${each.name}` === image.name)!;
            expect(image.labels.map(({ text, size, color }) => ({ text, size, color }))).toEqual([
                { text: project.title, size: 20, color: palette.fg },
                { text: project.line, size: 18, color: palette.muted },
                ...project.tags.map((text) => ({ text, size: 18, color: palette.fg })),
            ]);
        }
    });

    it("reads the kit's plain chip from its tokens, in the face the portfolio sets chips in", () => {
        expect(theme.pill).toEqual({
            face: 'mono',
            textSize: 13.6,
            leading: 1.2,
            paddingInline: 12,
            paddingBlock: 4,
            gap: 8,
            radius: 22,
            border: 1,
        });
    });

    it("draws each tag in the kit's chip, scaled to its text, outlined in the line color", () => {
        const scale = 18 / theme.pill.textSize;
        const height = 18 * theme.pill.leading + 2 * (theme.pill.paddingBlock * scale + 1);
        for (const image of projectImages) {
            const palette = theme[image.scheme];
            const project = projects.find((each) => `project-${each.name}` === image.name)!;
            const chips = [
                ...image.svg.matchAll(
                    new RegExp(
                        `<rect x="([\\d.]+)" y="[\\d.]+" width="([\\d.]+)" height="([\\d.]+)" rx="([\\d.]+)" fill="none" stroke="${palette.line}"/>`,
                        'g'
                    )
                ),
            ]
                .map((match) => match.slice(1).map(Number))
                .filter(([, , chipHeight]) => Math.abs(chipHeight! - (height - 1)) < 0.1);
            expect(chips).toHaveLength(project.tags.length);
            const tags = image.labels.slice(2);
            chips.forEach(([x, width, chipHeight, radius], index) => {
                // The text starts past the border and the kit's inline space, scaled.
                expect(tags[index]!.left - (x! - 0.5)).toBeCloseTo(
                    1 + theme.pill.paddingInline * scale,
                    0
                );
                // A chip wider than it is tall is a pill, its corner half its height.
                expect(radius).toBeCloseTo(chipHeight! / 2, 0);
                const next = chips[index + 1];
                if (next)
                    expect(next[0]! - (x! + width! + 1)).toBeCloseTo(theme.pill.gap * scale, 0);
            });
            const last = chips.at(-1)!;
            expect(last[0]! + last[1]!).toBeLessThanOrEqual(image.width - 12 - 16);
        }
    });

    it('fills nothing behind a label, so each is measured on the bare ground', () => {
        for (const image of projectImages) {
            expect(image.svg).not.toMatch(/fill-opacity=/);
            expect(image.svg).not.toMatch(/<rect\b[^>]*fill="#/);
            expect(lowTextContrast(image, theme[image.scheme])).toEqual([]);
        }
    });

    it('gives each card a title that holds every word drawn on it and where it goes', () => {
        for (const image of projectImages) {
            for (const label of image.labels) expect(image.title).toContain(label.text);
            expect(image.title).toMatch(
                / Opens its page on jasonsdevspace\.com, with the live (?:demo|site|app) and the code\.$/
            );
        }
        expect(
            projectTitle(projects.find((project) => project.name === 'inventory-reservations')!)
        ).toBe(
            'inventory-reservations. Inventory that never oversells. Node.js, PostgreSQL. Opens its page on jasonsdevspace.com, with the live demo and the code.'
        );
    });

    it.each(projectImages.map((image) => [image.file, image] as const))(
        'keeps every label inside the outline of %s with room on each side',
        (_, image) => {
            const { width, height } = outlineOf(image);
            expect(image.labels.length).toBeGreaterThan(0);
            for (const label of image.labels) {
                expect(label.left).toBeGreaterThanOrEqual(0.5 + 12);
                expect(label.right).toBeLessThanOrEqual(0.5 + width - 12);
                expect(label.top).toBeGreaterThanOrEqual(0.5 + 8);
                expect(label.bottom).toBeLessThanOrEqual(0.5 + height - 8);
            }
        }
    );

    it('sets each arrow after the name as far from it as the help cards set theirs, in sizes of the text', () => {
        const gapOf = (image: Image, label: Image['labels'][number], weight: number): number => {
            const start = Number(/<path d="M([\d.]+) /.exec(image.svg)?.[1]);
            const setting = { face: 'sans', size: label.size, weight } as const;
            return (start - inkEndOf(label.text, label.left, setting)) / label.size;
        };
        const help = byFile('assets/card-lead-light.svg');
        const expected = gapOf(help, help.labels.at(-1)!, theme.weight.medium);
        for (const image of projectImages)
            expect(gapOf(image, image.labels[0]!, theme.weight.strong)).toBeCloseTo(expected, 2);
    });

    it('is shown in the README at the width it is drawn at', () => {
        for (const image of projectImages.filter((each) => each.scheme === 'light'))
            expect(readme).toContain(
                `src="assets/${image.name}-light.svg" width="${image.width}">`
            );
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
        const image = byFile('assets/card-lead-light.svg');
        const at = (size: number) =>
            smallLabels({
                ...image,
                labels: [{ ...image.labels[0]!, kind: 'meaning' as const, size }],
            });
        expect(at(17.2)).toHaveLength(1);
        expect(at(17.3)).toEqual([]);
    });

    it('passes over a wide label a phone never shows', () => {
        const wide = { ...phoneLabel, layout: 'wide' as const, size: 11 };
        expect(smallLabels({ ...header, labels: [wide] })).toEqual([]);
    });

    it('holds a wide label to 12 pixels where the phone layout stops', () => {
        const at = (size: number) =>
            smallWideLabels({
                ...header,
                labels: [{ ...phoneLabel, layout: 'wide' as const, size }],
            });
        expect(at(15.9)).toHaveLength(1);
        expect(at(16)).toEqual([]);
        expect(smallWideLabels({ ...header, labels: [{ ...phoneLabel, size: 11 }] })).toEqual([]);
    });

    it("tags only the timeline's end markers as markers", () => {
        const markers = images.flatMap((image) =>
            image.labels.filter((label) => label.kind === 'marker').map((label) => label.text)
        );
        expect([...new Set(markers)].sort()).toEqual(['20+ years ago', 'now']);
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
    it('fail an alt text of more than one sentence or 150 characters', () => {
        expect(altProblems('A timeline. It runs to now.')).toEqual(['more than one sentence']);
        expect(altProblems('a'.repeat(150))).toHaveLength(1);
        expect(altProblems(undefined)).toEqual(['no alt text']);
        expect(altProblems('A timeline from 20+ years ago to now')).toEqual([]);
    });
});

describe('every image', () => {
    it.each(images.map((image) => [image.file, image] as const))(
        'draws every run of glyphs in %s at exactly the size its label records',
        (_, image) => {
            // Each run of glyphs is placed by a translate and sized by a scale.
            const scales = [
                ...image.svg.matchAll(/translate\([^)]*\) scale\(([\d.]+)\)"><use/g),
            ].map((match) => Number(match[1]));
            const sizes = image.labels.map((label) => label.size / 100);
            if (image.name === 'stats') {
                // The stats band also draws its numbers' count-up frames, which are not labels,
                // so each run there is drawn at a size one of its labels records.
                expect(new Set(scales)).toEqual(new Set(sizes));
            } else {
                expect(scales).toEqual(sizes);
            }
        }
    );
});
