import { extentOf, inkEndOf, type Setting } from './fonts.ts';
import { baseStyle, type Drawn, frame, n, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The help section's two cards and two pill buttons, drawn since a README keeps no CSS for rounded
 * corners or a gap between boxes. Each card is drawn wide enough that two sit side by side on a
 * desktop and each fills a phone's column alone, so the README needs no width query. Each card's
 * outline starts at its left edge, in line with the heading and the text around it, and clear
 * space is drawn to its right and under it, which makes the gap to the next card. Every size is
 * set for the phone, where a card shrinks to the column.
 */

/** A card's width, as the README draws it on a desktop. */
export const cardWidth = 380;

/** The clear space drawn right of and under each card, the gap to the next one. */
export const cardGap = 12;

/** The space inside a card's outline. */
const padding = 20;

/** The step between lines of the card's text, its size times the kit's body leading of 1.5. */
const lineStep = 27;

/** How far the label's capitals rise above its baseline, so they start at the padding. */
const labelRise = 13;

/** The space from the label's baseline to the top of the first line of text. */
const afterLabel = 16;

/** The space added above the link line, past one line's step. */
const beforeLink = 12;

/** How far the link line's letters reach below its baseline, so the padding starts under them. */
const linkDrop = 5;

/** A help card: its label, its two sentences and the line that names where it goes. */
interface Card {
    readonly name: string;
    readonly label: string;
    readonly text: string;
    readonly link: string;
}

export const cards: readonly Card[] = [
    {
        name: 'card-lead',
        label: 'ENGINEERING LEADER',
        text: 'Cross-functional teams of engineers, QA and UX. Hiring, 1:1s, roadmaps and delivery.',
        link: 'How I lead',
    },
    {
        name: 'card-build',
        label: 'STAFF SOFTWARE ENGINEER',
        text: 'Full stack, front end to database to cloud. Most recently TypeScript, PostgreSQL and AWS.',
        link: 'Projects and decisions',
    },
];

/**
 * A card's title and alt text: its label in sentence case, so a screen reader does not spell the
 * capitals, then its sentences and where it goes.
 */
export const cardTitle = ({ label, text, link }: Card): string => {
    const lower = label.toLowerCase();
    return `${lower.charAt(0).toUpperCase()}${lower.slice(1)}: ${text.charAt(0).toLowerCase()}${text.slice(1)} Opens ${link}.`;
};

/** The arrow after a card's link line, in sizes of the link's text. */
const arrow = { gap: 0.4, length: 0.68, head: 0.26, rise: 0.34, stroke: 0.1 };

/** The arrow drawn after a line of text set from x on a baseline, sized to the text. */
export const arrowAfter = (
    text: string,
    { x, baseline }: { readonly x: number; readonly baseline: number },
    setting: Setting,
    color: string
): string => {
    const size = setting.size;
    const start = inkEndOf(text, x, setting) + arrow.gap * size;
    const end = start + arrow.length * size;
    const middle = baseline - arrow.rise * size;
    const head = arrow.head * size;
    return `<path d="M${n(start)} ${n(middle)}H${n(end)}M${n(end - head)} ${n(middle - head)}L${n(end)} ${n(middle)}L${n(end - head)} ${n(middle + head)}" fill="none" stroke="${color}" stroke-width="${n(arrow.stroke * size)}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

/** A paragraph broken into lines that fit a width. */
export const wrap = (text: string, room: number, setting: Setting): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
        const next = line === '' ? word : `${line} ${word}`;
        const { left, right } = extentOf(next, 0, setting);
        if (right - left > room && line !== '') {
            lines.push(line);
            line = word;
        } else line = next;
    }
    lines.push(line);
    return lines;
};

/** The two cards, each the same height, so they line up side by side. */
export const drawCards = (theme: Theme, palette: Palette): [string, Drawn][] => {
    const label: Setting = {
        face: 'mono',
        size: 18,
        weight: theme.weight.medium,
        // The kit's --dk-tracking-caps, written here since the resolver file gives no em values.
        tracking: 0.06,
    };
    const body: Setting = { face: 'sans', size: 18, weight: theme.weight.normal };
    const linkSetting: Setting = { face: 'sans', size: 18, weight: theme.weight.medium };
    const room = cardWidth - cardGap - 2 * padding;
    const lineCount = Math.max(...cards.map((card) => wrap(card.text, room, body).length));
    const labelBaseline = padding + labelRise;
    const linkBaseline = labelBaseline + afterLabel + lineStep * (lineCount + 1) + beforeLink;
    const boxHeight = linkBaseline + linkDrop + padding;
    const height = boxHeight + cardGap;
    return cards.map((card) => {
        const writer = new Writer();
        const x = padding;
        const parts = [
            writer.text(card.label, x, labelBaseline, {
                ...label,
                color: palette.muted,
                layout: 'only',
            }),
            ...wrap(card.text, room, body).map((line, index) =>
                writer.text(line, x, labelBaseline + afterLabel + lineStep * (index + 1), {
                    ...body,
                    color: palette.fg,
                    layout: 'only',
                })
            ),
        ];
        parts.push(
            writer.text(card.link, x, linkBaseline, {
                ...linkSetting,
                color: palette.accent,
                layout: 'only',
            })
        );
        parts.push(
            arrowAfter(card.link, { x, baseline: linkBaseline }, linkSetting, palette.accent)
        );
        const outline = `<rect x="0.5" y="0.5" width="${cardWidth - cardGap - 1}" height="${boxHeight - 1}" rx="${theme.radiusLarge}" fill="none" stroke="${palette.line}"/>`;
        const title = cardTitle(card);
        return [
            card.name,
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

/** A pill button: its text, and the title that names where it goes. */
interface Pill {
    readonly name: string;
    readonly text: string;
    readonly title: string;
}

export const pills: readonly Pill[] = [
    {
        name: 'pill-site',
        text: 'jasonsdevspace.com',
        title: "jasonsdevspace.com. Opens the portfolio's home page.",
    },
    {
        name: 'pill-career',
        text: 'Career history',
        title: 'Career history. Opens the career page on jasonsdevspace.com.',
    },
];

/** The space beside a pill's text, the kit's --dk-space-3. */
const pillPadding = 12;

/** The clear space drawn right of and under each pill, so two set on one line keep a gap. */
const pillGap = 7;

/**
 * The pill buttons, each drawn at the size a page shows it, around its own text, and outlined in
 * the kit's control color so each reads as a button.
 */
export const drawPills = (theme: Theme, palette: Palette): [string, Drawn][] => {
    const setting: Setting = {
        face: 'sans',
        size: 14,
        weight: theme.weight.medium,
        anchor: 'middle',
    };
    const height = 44;
    return pills.map((pill) => {
        const writer = new Writer();
        const { left, right } = extentOf(pill.text, 0, setting);
        // The padding is held from the outline's line, which sits half a pixel in at each end.
        const width = Math.ceil(right - left) + 2 * pillPadding + 1 + pillGap;
        const text = writer.text(pill.text, (width - pillGap) / 2, 23, {
            ...setting,
            color: palette.fg,
            layout: 'only',
        });
        const outline = `<rect x="0.5" y="0.5" width="${width - pillGap - 1}" height="${height - pillGap - 1}" rx="${(height - pillGap - 1) / 2}" fill="none" stroke="${palette.control}"/>`;
        return [
            pill.name,
            {
                title: pill.title,
                svg: frame({ width, height }, pill.title, baseStyle, [
                    writer.defs(),
                    outline,
                    text,
                ]),
                width,
                height,
                labels: writer.labels,
            },
        ];
    });
};
