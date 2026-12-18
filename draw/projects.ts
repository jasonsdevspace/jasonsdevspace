import { readFileSync } from 'node:fs';

import { arrowAfter, cardGap, cardWidth, wrap } from './cards.ts';
import { lineMetricsOf, type Setting, shape } from './fonts.ts';
import { baseStyle, type Drawn, frame, n, Writer } from './svg.ts';
import type { Palette, Scheme, Theme } from './tokens.ts';

/*
 * The Projects section's four cards, each a real screenshot of the project's live site above its
 * name, one line and its tags, drawn as one linked image since a README keeps no CSS for rounded
 * corners or a gap between boxes. They share the help cards' width, corner and gap, so two sit side
 * by side on a desktop and each fills a phone's column alone. Every size is set for the phone,
 * where a card shrinks to the column.
 */

/** The space inside a card's outline, around the screenshot and the text under it. */
const padding = 16;

/** The screenshot's width, the card's inside less its padding. */
const shotWidth = cardWidth - cardGap - 2 * padding;

/** The screenshot's height, in the 8 by 5 shape the screenshot script saves each picture in. */
const shotHeight = (shotWidth * 5) / 8;

/** The space from the screenshot to the top of the name's capitals. */
const afterShot = 20;

/** How far the name's capitals rise above its baseline, Inter's cap height at 20. */
const nameRise = 15;

/** The step between the name and each line under it, 18 times the kit's body leading of 1.5. */
const lineStep = 27;

/** The space from the last line's baseline to the top of the tag chips. */
const afterLine = 18;

/**
 * A tag's text size, the line's 18 rather than the kit's caption, which would fall under 14 pixels
 * in a 308 pixel phone column. The chip around it keeps the kit's proportions to its text.
 */
const tagSize = 18;

/** A project card: its slug, the name it shows, its line, its tags and what it opens. */
interface Project {
    /** The project's slug, which names its screenshots and its page on jasonsdevspace.com. */
    readonly name: string;
    readonly title: string;
    readonly line: string;
    readonly tags: readonly string[];
    /** What the project's page opens with besides the code. */
    readonly live: string;
}

export const projects: readonly Project[] = [
    {
        name: 'inventory-reservations',
        title: 'inventory-reservations',
        line: 'The last unit sells exactly once.',
        tags: ['Node.js', 'PostgreSQL'],
        live: 'live demo',
    },
    {
        name: 'shelflens',
        title: 'ShelfLens',
        line: 'Product search that forgives typos.',
        tags: ['React', 'GraphQL'],
        live: 'live demo',
    },
    {
        name: 'design-kit',
        title: 'design-kit',
        line: 'Design system on npm, AA tested.',
        tags: ['React', 'Vitest'],
        live: 'live site',
    },
    {
        name: 'gametabletally',
        title: 'Game Table Tally',
        line: 'Card game scores, works offline.',
        tags: ['React', 'Vite'],
        live: 'live app',
    },
];

/** Where a card links: the project's page on jasonsdevspace.com. */
export const projectPage = ({ name }: Project): string =>
    `https://jasonsdevspace.com/projects/${name}/`;

/** A card's title and alt text: every word drawn on it, then where it goes. */
export const projectTitle = ({ title, line, tags, live }: Project): string =>
    `${title}. ${line} ${tags.join(', ')}. Opens its page on jasonsdevspace.com, with the ${live} and the code.`;

/**
 * The kit's chip around text set at another size, each space scaled by the text's size over the
 * kit's caption, so it keeps the kit's proportions. The border stays one unit, a hairline at any
 * size. The text sits in its line box as CSS centers it, by the face's ascent and descent, and the
 * corner is held to half the height, as CSS holds a radius larger than the box.
 */
export const chipOf = (pill: Theme['pill'], setting: Setting) => {
    const scale = setting.size / pill.textSize;
    const lineBox = setting.size * pill.leading;
    const paddingBlock = pill.paddingBlock * scale;
    const height = lineBox + 2 * (paddingBlock + pill.border);
    const { ascent, descent } = lineMetricsOf(setting.face, setting.weight);
    const halfLeading = (lineBox - (ascent + descent) * setting.size) / 2;
    return {
        border: pill.border,
        paddingInline: pill.paddingInline * scale,
        paddingBlock,
        gap: pill.gap * scale,
        height,
        radius: Math.min(pill.radius * scale, height / 2),
        baseline: pill.border + paddingBlock + halfLeading + ascent * setting.size,
    };
};

/** The four cards, each the same height, so every row lines up. */
export const drawProjects = (theme: Theme, palette: Palette, scheme: Scheme): [string, Drawn][] => {
    const nameSetting: Setting = { face: 'sans', size: 20, weight: theme.weight.strong };
    // The line is 14.6 pixels in a 308 pixel phone column.
    const body: Setting = { face: 'sans', size: 18, weight: theme.weight.normal };
    const tag: Setting = { face: theme.pill.face, size: tagSize, weight: theme.weight.normal };
    const chip = chipOf(theme.pill, tag);
    const lineCount = Math.max(...projects.map((each) => wrap(each.line, shotWidth, body).length));
    const nameBaseline = padding + shotHeight + afterShot + nameRise;
    const chipTop = nameBaseline + lineStep * lineCount + afterLine;
    // Rounded up to a whole unit, so the outline lands on whole pixels and the gap stays whole.
    const boxHeight = Math.ceil(chipTop + chip.height + padding);
    const height = boxHeight + cardGap;
    return projects.map((project) => {
        const writer = new Writer();
        const shot = readFileSync(
            new URL(`../assets/${project.name}-${scheme}.webp`, import.meta.url)
        ).toString('base64');
        const place = `x="${padding}" y="${padding}" width="${shotWidth}" height="${n(shotHeight)}"`;
        const parts = [
            `<clipPath id="shot"><rect ${place} rx="${theme.radius}"/></clipPath>`,
            `<image href="data:image/webp;base64,${shot}" ${place} clip-path="url(#shot)" preserveAspectRatio="xMidYMid slice"/>`,
            // The screenshot's own outline, so a white page keeps its edge on a white README.
            `<rect x="${padding + 0.5}" y="${padding + 0.5}" width="${shotWidth - 1}" height="${n(shotHeight - 1)}" rx="${theme.radius}" fill="none" stroke="${palette.line}"/>`,
            writer.text(project.title, padding, nameBaseline, {
                ...nameSetting,
                color: palette.fg,
                layout: 'only',
            }),
            arrowAfter(
                project.title,
                { x: padding, baseline: nameBaseline },
                nameSetting,
                palette.accent
            ),
            ...wrap(project.line, shotWidth, body).map((text, index) =>
                writer.text(text, padding, nameBaseline + lineStep * (index + 1), {
                    ...body,
                    color: palette.muted,
                    layout: 'only',
                })
            ),
        ];
        let x = padding;
        for (const text of project.tags) {
            const width = shape(text, tag).width + 2 * (chip.paddingInline + chip.border);
            const inset = chip.border / 2;
            parts.push(
                `<rect x="${n(x + inset)}" y="${n(chipTop + inset)}" width="${n(width - chip.border)}" height="${n(chip.height - chip.border)}" rx="${n(chip.radius - inset)}" fill="none" stroke="${palette.line}"/>`,
                writer.text(text, x + chip.border + chip.paddingInline, chipTop + chip.baseline, {
                    ...tag,
                    color: palette.fg,
                    layout: 'only',
                })
            );
            x += width + chip.gap;
        }
        const outline = `<rect x="0.5" y="0.5" width="${cardWidth - cardGap - 1}" height="${n(boxHeight - 1)}" rx="${theme.radiusLarge}" fill="none" stroke="${palette.line}"/>`;
        const title = projectTitle(project);
        return [
            `project-${project.name}`,
            {
                title,
                svg: frame({ width: cardWidth, height }, title, baseStyle, [
                    writer.defs(),
                    outline,
                    ...parts,
                ]),
                width: cardWidth,
                height,
                labels: writer.labels,
            },
        ];
    });
};
