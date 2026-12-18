import { extentOf, inkEndOf, type Setting } from './fonts.ts';
import { baseStyle, type Drawn, frame, n, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The help section's two cards and two pill buttons, drawn since a README keeps no CSS for rounded
 * corners or a gap between boxes. Each card is drawn wide enough that two sit side by side on a
 * desktop and each fills a phone's column alone, so the README needs no width query. A clear
 * margin is drawn around each card, which with the space between the two images makes the gap.
 * Every size is set for the phone, where a card shrinks to the column.
 */

/** A card's width, as the README draws it on a desktop. */
export const cardWidth = 380;

/** The clear margin around each card, half the gap between two. */
const margin = 6;

/** The space inside a card's outline. */
const padding = 20;

/** The step between lines of the card's text. */
const lineStep = 26;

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
        label: 'AS AN ENGINEERING LEADER',
        text: 'Cross-functional teams of engineers, QA and UX. Hiring, 1:1s, roadmaps and delivery.',
        link: 'How I lead',
    },
    {
        name: 'card-build',
        label: 'AS A STAFF SOFTWARE ENGINEER',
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

/** A paragraph broken into lines that fit a width. */
const wrap = (text: string, room: number, setting: Setting): string[] => {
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
        tracking: 0.04,
    };
    const body: Setting = { face: 'sans', size: 18, weight: theme.weight.normal };
    const linkSetting: Setting = { face: 'sans', size: 18, weight: theme.weight.medium };
    const room = cardWidth - 2 * margin - 2 * padding;
    const lineCount = Math.max(...cards.map((card) => wrap(card.text, room, body).length));
    const labelBaseline = margin + padding + labelRise;
    const linkBaseline = labelBaseline + afterLabel + lineStep * (lineCount + 1) + beforeLink;
    const boxHeight = linkBaseline + linkDrop + padding - margin;
    const height = boxHeight + 2 * margin;
    return cards.map((card) => {
        const writer = new Writer();
        const x = margin + padding;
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
        const size = linkSetting.size;
        const start = inkEndOf(card.link, x, linkSetting) + arrow.gap * size;
        const end = start + arrow.length * size;
        const middle = linkBaseline - arrow.rise * size;
        const head = arrow.head * size;
        parts.push(
            `<path d="M${n(start)} ${n(middle)}H${n(end)}M${n(end - head)} ${n(middle - head)}L${n(end)} ${n(middle)}L${n(end - head)} ${n(middle + head)}" fill="none" stroke="${palette.accent}" stroke-width="${n(arrow.stroke * size)}" stroke-linecap="round" stroke-linejoin="round"/>`
        );
        const outline = `<rect x="${margin + 0.5}" y="${margin + 0.5}" width="${cardWidth - 2 * margin - 1}" height="${boxHeight - 1}" rx="${theme.radius}" fill="none" stroke="${palette.line}"/>`;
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

/** The pill buttons, each drawn at the size a page shows it, around its own text. */
export const drawPills = (theme: Theme, palette: Palette): [string, Drawn][] => {
    const setting: Setting = {
        face: 'sans',
        size: 14,
        weight: theme.weight.medium,
        anchor: 'middle',
    };
    const height = 36;
    return pills.map((pill) => {
        const writer = new Writer();
        const { left, right } = extentOf(pill.text, 0, setting);
        const width = Math.ceil(right - left) + 32;
        const text = writer.text(pill.text, width / 2, 23, {
            ...setting,
            color: palette.fg,
            layout: 'only',
        });
        const outline = `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${(height - 1) / 2}" fill="none" stroke="${palette.line}"/>`;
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
