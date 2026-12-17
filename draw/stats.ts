import { extentOf, reachOf, type Setting } from './fonts.ts';
import { baseStyle, type Drawn, frame, n, phoneWidth, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The stats band: the years building software, the years as tech lead and the decisions written
 * down, each figure rolling up once like a counter. Wide, the three sit side by side. On a phone
 * they stack, each with its label beside it.
 */

const width = 800;
const height = 216;

/** How far the wide layout sits down the band, centering it in the height a phone needs. */
const wideTop = 24;

/** The step between rows on a phone. */
const rowStep = 72;

/** A figure's weight, heavier than any heading, so it reads first. */
const figureWeight = 700;

/** A figure in the band, and the label under or beside it. */
interface Figure {
    readonly value: number;
    readonly plus: boolean;
    readonly wide: readonly string[];
    readonly phone: string;
}

const figures = (decisions: number): Figure[] => [
    { value: 20, plus: true, wide: ['years building software'], phone: 'years building software' },
    {
        value: 10,
        plus: true,
        wide: ['years as tech lead, shipping', 'production code'],
        phone: 'years as tech lead, shipping code',
    },
    {
        value: decisions,
        plus: false,
        wide: ['decisions written down, each', 'with what it cost'],
        phone: 'decisions written down, with costs',
    },
];

export const statsTitle = (decisions: number): string =>
    `Three figures: more than 20 years building software, more than 10 years as tech lead shipping production code, and ${decisions} decisions written down, with costs`;

const style = [
    ...baseStyle,
    '@keyframes roll{from{transform:translateY(var(--s))}}',
    '@keyframes fade{from{opacity:0}}',
    '@keyframes bar{from{transform:scaleX(0)}}',
    '.o{animation:roll 900ms cubic-bezier(0.2,0,0,1) backwards}',
    '.p,.t{animation:fade 900ms cubic-bezier(0.2,0,0,1) backwards}',
    '.q{transform-box:fill-box;transform-origin:left;animation:bar 200ms cubic-bezier(0.2,0,0,1) backwards}',
];

/** How one layout sets its figures. */
interface Scale {
    readonly size: number;
    readonly column: number;
    readonly step: number;
}

/**
 * The digits of a figure, each a column that rolls from zero to its value: the leading digits
 * count straight up, and the last runs once through every digit before it settles.
 */
const columnsOf = (value: number): number[][] => {
    const digits = String(value).split('').map(Number);
    return digits.map((digit, index) =>
        index === digits.length - 1 && digits.length > 1
            ? [
                  ...Array.from({ length: 10 }, (_, d) => d),
                  ...Array.from({ length: digit + 1 }, (_, d) => d),
              ]
            : Array.from({ length: digit + 1 }, (_, d) => d)
    );
};

/** Where one figure goes and how it is drawn. */
interface Placement {
    readonly id: string;
    readonly figure: Figure;
    readonly x: number;
    readonly baseline: number;
    readonly scale: Scale;
    readonly delay: number;
    readonly bar: { readonly y: number; readonly width: number; readonly height: number };
    readonly layout: 'wide' | 'phone';
}

/** One figure's rolling digits, its plus and its bar, with the figure recorded as a label. */
const drawFigure = (place: Placement, palette: Palette, writer: Writer): string[] => {
    const { id, figure, x, baseline, scale, delay, bar } = place;
    const setting: Setting = {
        face: 'sans',
        size: scale.size,
        weight: figureWeight,
        tabular: true,
    };
    const digitsEnd = x + scale.column * String(figure.value).length;
    writer.labels.push({
        text: `${figure.value}${figure.plus ? '+' : ''}`,
        size: scale.size,
        color: palette.fg,
        left: x,
        right: figure.plus ? extentOf('+', digitsEnd, setting).right : digitsEnd,
        ...reachOf(`${figure.value}${figure.plus ? '+' : ''}`, baseline, setting),
        layout: place.layout,
        kind: 'meaning',
    });
    const parts = columnsOf(figure.value).flatMap((stack, index) => {
        const middle = x + scale.column / 2 + scale.column * index;
        const clipId = `${id}${index}`;
        const top = baseline - scale.size * 0.86;
        return [
            `<clipPath id="${clipId}"><rect x="${n(x - 2 + scale.column * index)}" y="${n(top)}" width="${n(scale.column + 4)}" height="${n(scale.size * 1.08)}"/></clipPath>`,
            `<g clip-path="url(#${clipId})"><g class="o" style="--s:${scale.step * (stack.length - 1)}px;animation-delay:${delay}ms">`,
            ...stack.map((digit, row) =>
                writer.glyphs(
                    String(digit),
                    { x: middle, y: baseline - scale.step * (stack.length - 1 - row) },
                    { ...setting, anchor: 'middle' },
                    { fill: palette.fg }
                )
            ),
            '</g></g>',
        ];
    });
    if (figure.plus)
        parts.push(
            writer.glyphs('+', { x: digitsEnd, y: baseline }, setting, {
                fill: palette.fg,
                attributes: `class="p" style="animation-delay:${delay}ms"`,
            })
        );
    parts.push(
        `<rect class="q" x="${x}" y="${bar.y}" width="${bar.width}" height="${bar.height}" fill="${palette.accent}" style="animation-delay:${delay + 900}ms"/>`
    );
    return parts;
};

export const drawStats = (theme: Theme, palette: Palette, decisions: number): Drawn => {
    const writer = new Writer();
    const normal = theme.weight.normal;
    const wideScale: Scale = { size: 37, column: 23, step: 48 };
    const phoneScale: Scale = { size: 44, column: 27.5, step: 56 };
    const wide = [
        '<g class="W">',
        `<path d="M0 0.5H800M260 ${wideTop + 24}V${wideTop + 124}M540 ${wideTop + 24}V${wideTop + 124}" stroke="${palette.line}" vector-effect="non-scaling-stroke"/>`,
        ...figures(decisions).flatMap((figure, index) => {
            const x = [0, 284, 564][index] ?? 0;
            const delay = 600 + 120 * index;
            return [
                ...drawFigure(
                    {
                        id: `w${index}`,
                        figure,
                        x,
                        baseline: wideTop + 58,
                        scale: wideScale,
                        delay,
                        bar: { y: wideTop + 70, width: 48, height: 3 },
                        layout: 'wide',
                    },
                    palette,
                    writer
                ),
                `<g class="t" style="animation-delay:${delay}ms">`,
                ...figure.wide.map((words, line) =>
                    writer.text(words, x, wideTop + 98 + 18 * line, {
                        face: 'sans',
                        size: 13,
                        weight: normal,
                        color: palette.muted,
                        layout: 'wide',
                    })
                ),
                '</g>',
            ];
        }),
        '</g>',
    ];
    const phone = [
        '<g class="N">',
        `<path d="M0 0.5H800M0 ${rowStep + 0.5}H800M0 ${2 * rowStep + 0.5}H800" stroke="${palette.line}" vector-effect="non-scaling-stroke"/>`,
        ...figures(decisions).flatMap((figure, index) => {
            const row = rowStep * index;
            const delay = 600 + 120 * index;
            return [
                ...drawFigure(
                    {
                        id: `n${index}`,
                        figure,
                        x: 0,
                        baseline: row + 48,
                        scale: phoneScale,
                        delay,
                        bar: { y: row + 54, width: 80, height: 5 },
                        layout: 'phone',
                    },
                    palette,
                    writer
                ),
                writer.text(figure.phone, 120, row + 48, {
                    face: 'sans',
                    size: 36.4,
                    weight: normal,
                    color: palette.muted,
                    layout: 'phone',
                    attributes: `class="t" style="animation-delay:${delay}ms"`,
                }),
            ];
        }),
        '</g>',
    ];
    const title = statsTitle(decisions);
    return {
        title,
        svg: frame({ width, height }, title, style, [writer.defs(), ...wide, ...phone]),
        width,
        height,
        labels: writer.labels,
        phoneAt: phoneWidth,
    };
};
