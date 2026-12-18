import { extentOf, reachOf, type Setting } from './fonts.ts';
import { baseStyle, type Drawn, frame, n, phoneWidth, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The stats band: the years building software, the years as a lead or manager and the years as a
 * computer nerd, the counted figures rolling up once like a counter and the endless one fading in.
 * Wide, the three sit side by side between two rules. On a phone they stack, each with its label
 * beside it.
 */

const width = 800;
const height = 216;

/**
 * How far the wide layout sits down the band, centering its figures and labels between the two
 * rules, in the height a phone needs.
 */
const wideTop = 31;

/** The step between rows on a phone. */
const rowStep = 72;

/** A figure's weight, heavier than any heading, so it reads first. */
const figureWeight = 700;

/**
 * A figure in the band, and the label under or beside it: a count that rolls up, or the infinity
 * sign that fades in whole.
 */
type Figure = ({ readonly value: number; readonly plus: boolean } | { readonly endless: true }) & {
    readonly wide: readonly string[];
    readonly phone: string;
};

const figures: Figure[] = [
    { value: 20, plus: true, wide: ['years building software'], phone: 'years building software' },
    {
        value: 10,
        plus: true,
        wide: ['years as a lead or manager,', 'shipping production code'],
        phone: 'years leading, shipping code',
    },
    { endless: true, wide: ['years as a computer nerd'], phone: 'years as a computer nerd' },
];

export const statsTitle =
    'Three figures: more than 20 years building software, more than 10 years as a lead or manager, shipping production code, and infinite years as a computer nerd';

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

/**
 * The infinity sign, drawn as a stroked lemniscate since Inter as the site serves it has no glyph
 * for it. Its measures are Inter's own at weight 700, at a size of 100: the stroke is the stem of
 * the "1", the height is the flat top of the "1" above the baseline, and the width is a share of a
 * tabular figure's advance, wide enough that the two loops read as one sign beside 20+ and 10+.
 */
export const infinity = { stem: 14.9, height: 72.75, advance: 64.65, widthOfAdvances: 1.5 };

/** The points of the sign at a size, from its left edge on the baseline. */
const infinityPoints = (x: number, baseline: number, size: number): [number, number][] => {
    const scale = size / 100;
    const stem = infinity.stem * scale;
    const width = infinity.widthOfAdvances * infinity.advance * scale;
    const height = infinity.height * scale;
    const across = (width - stem) / 2;
    // A lemniscate of Bernoulli reaches 1 over 2 root 2 of its half width up and down, so this
    // stretch makes its centerline run the height less the stroke.
    const stretch = (height - stem) / 2 / (1 / (2 * Math.SQRT2));
    return Array.from({ length: 96 }, (_, index) => {
        const turn = (index / 96) * 2 * Math.PI;
        const lean = 1 + Math.sin(turn) ** 2;
        return [
            x + width / 2 + (across * Math.cos(turn)) / lean,
            baseline - height / 2 + (stretch * Math.sin(turn) * Math.cos(turn)) / lean,
        ];
    });
};

/** The infinity sign faded in whole, recorded as a label. */
const drawInfinity = (place: Placement, palette: Palette, writer: Writer): string[] => {
    const { x, baseline, scale, delay } = place;
    const unit = scale.size / 100;
    writer.labels.push({
        text: '∞',
        size: scale.size,
        color: palette.fg,
        left: x,
        right: x + infinity.widthOfAdvances * infinity.advance * unit,
        top: baseline - infinity.height * unit,
        bottom: baseline,
        layout: place.layout,
        kind: 'meaning',
    });
    const d = infinityPoints(x, baseline, scale.size)
        .map(([px, py], index) => `${index === 0 ? 'M' : 'L'}${n(px)} ${n(py)}`)
        .join('');
    return [
        `<path class="p" style="animation-delay:${delay}ms" d="${d}Z" fill="none" stroke="${palette.fg}" stroke-width="${n(infinity.stem * unit)}" stroke-linejoin="round"/>`,
    ];
};

/** One figure's rolling digits and its plus, with the figure recorded as a label. */
const drawCount = (
    place: Placement,
    figure: { readonly value: number; readonly plus: boolean },
    palette: Palette,
    writer: Writer
): string[] => {
    const { id, x, baseline, scale, delay } = place;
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
    return parts;
};

/** One figure and its bar. */
const drawFigure = (place: Placement, palette: Palette, writer: Writer): string[] => {
    const { figure, x, delay, bar } = place;
    const parts =
        'endless' in figure
            ? drawInfinity(place, palette, writer)
            : drawCount(place, figure, palette, writer);
    parts.push(
        `<rect class="q" x="${x}" y="${bar.y}" width="${bar.width}" height="${bar.height}" fill="${palette.accent}" style="animation-delay:${delay + 900}ms"/>`
    );
    return parts;
};

export const drawStats = (theme: Theme, palette: Palette): Drawn => {
    const writer = new Writer();
    const normal = theme.weight.normal;
    const wideScale: Scale = { size: 37, column: 23, step: 48 };
    const phoneScale: Scale = { size: 44, column: 27.5, step: 56 };
    const wide = [
        '<g class="W">',
        `<path d="M0 0.5H800M0 ${height - 0.5}H800M260 ${wideTop + 27}V${wideTop + 127}M540 ${wideTop + 27}V${wideTop + 127}" stroke="${palette.line}" vector-effect="non-scaling-stroke"/>`,
        ...figures.flatMap((figure, index) => {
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
                    writer.text(words, x, wideTop + 98 + 22 * line, {
                        face: 'sans',
                        size: 16,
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
        ...figures.flatMap((figure, index) => {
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
    const title = statsTitle;
    return {
        title,
        svg: frame({ width, height }, title, style, [writer.defs(), ...wide, ...phone]),
        width,
        height,
        labels: writer.labels,
        phoneAt: phoneWidth,
    };
};
