import { baseStyle, type Drawn, frame, type TextOptions, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The race between two buyers for the last unit, as a sequence diagram whose four numbered steps
 * match the list under it in the README. Each step comes in once, in order. It is drawn at one
 * size, which a phone shrinks with its labels still large enough to read.
 */

export const raceTitle =
    'The race between buyer A and buyer B in four numbered steps, opening the inventory-reservations demo';

const width = 400;
const height = 472;

/** The step numbers' weight, heavier than a heading, so each reads inside its dot. */
const numberWeight = 700;

const style = [
    '@keyframes in{from{opacity:0;transform:translateY(6px)}}',
    '.i{animation:in 350ms cubic-bezier(0.2,0,0,1) backwards}',
    '@keyframes out{from{opacity:1}}',
    '.x{opacity:0;animation:out 350ms cubic-bezier(0.2,0,0,1) backwards}',
    // The phone switch is left out, since the race has one layout.
    ...baseStyle.slice(1),
];

/** The labels' size, 14 pixels when a phone draws the race 308 wide. */
const labelSize = 18.2;

/** The step numbers' size, 12 pixels at 308 wide, which a marker may sit at. */
const numberSize = 16;

export const drawRace = (theme: Theme, palette: Palette): Drawn => {
    const writer = new Writer();
    const { fg, muted, accent, line } = palette;
    const label = (color: string, extra: Partial<TextOptions> = {}): TextOptions => ({
        face: 'sans',
        size: labelSize,
        weight: theme.weight.normal,
        anchor: 'middle',
        color,
        layout: 'only',
        ...extra,
    });
    const lifeline = `stroke="${fg}" stroke-opacity="0.5" stroke-width="2"`;
    // A state's box is edged like the lifelines, so it reads on every ground and on the band.
    const box = (x: number, y: number, boxWidth: number): string =>
        `<rect x="${x}" y="${y}" width="${boxWidth}" height="34" rx="${theme.radius}" fill="none" stroke="${fg}" stroke-opacity="0.5" stroke-width="1.5"/>`;
    const step = (number: number, y: number): string[] => [
        `<circle cx="16" cy="${y}" r="12" fill="${accent}"/>`,
        writer.text(String(number), 16, y + 5.8, {
            face: 'sans',
            size: numberSize,
            marker: true,
            weight: numberWeight,
            anchor: 'middle',
            color: palette['on-accent'],
            layout: 'only',
        }),
    ];
    const gap = (delay: number, d: string): string =>
        `<path class="x" style="animation-delay:${delay}ms" d="${d}" ${lifeline}/>`;
    const body = [
        // The band goes down first, so every lifeline, box and label is drawn over it at full strength.
        '<g class="i" style="animation-delay:1240ms">',
        `<rect x="0" y="172" width="400" height="184" rx="${theme.radius}" fill="${line}" fill-opacity="0.5"/>`,
        '</g>',
        ...[
            ['Buyer A', 64],
            ['Database', 212],
            ['Buyer B', 360],
        ].map(([name, x]) =>
            writer.text(String(name), Number(x), 22, label(fg, { weight: theme.weight.strong }))
        ),
        `<path d="M64 36V464M360 36V464M212 36V124M212 158V180M212 204V214M212 248V306M212 340V372M212 406V464" ${lifeline}/>`,
        gap(770, 'M212 124V158'),
        gap(1240, 'M212 180V204'),
        gap(1710, 'M212 214V248'),
        gap(2650, 'M212 306V340'),
        gap(3120, 'M212 372V406'),
        '<g class="i" style="animation-delay:1240ms">',
        `<path d="M360 172V356" stroke="${fg}" stroke-opacity="0.5" stroke-width="6"/>`,
        writer.text('B waits for the lock', 340, 198, label(muted, { anchor: 'end' })),
        '</g>',
        '<g class="i" style="animation-delay:300ms">',
        ...step(1, 82),
        writer.text('Order last unit', 138, 68, label(fg)),
        `<path d="M64 82H202" stroke="${fg}" stroke-width="2" fill="none"/>`,
        `<path d="M206 82l-10 -6v12z" fill="${fg}"/>`,
        '</g>',
        '<g class="i" style="animation-delay:300ms">',
        writer.text('Order last unit', 286, 68, label(fg)),
        `<path d="M360 82H222" stroke="${fg}" stroke-width="2" fill="none"/>`,
        `<path d="M218 82l10 -6v12z" fill="${fg}"/>`,
        writer.text('same moment', 286, 106, label(muted)),
        '</g>',
        '<g class="i" style="animation-delay:770ms">',
        ...step(2, 141),
        `<rect x="144" y="124" width="136" height="34" rx="${theme.radius}" fill="none" stroke="${accent}" stroke-width="1.5"/>`,
        writer.text('Locked for A', 212, 147, label(accent)),
        '</g>',
        '<g class="i" style="animation-delay:1710ms">',
        ...step(3, 231),
        box(74, 214, 276),
        writer.text('1 available becomes 0, saved', 212, 237, label(fg)),
        '</g>',
        '<g class="i" style="animation-delay:2180ms">',
        writer.text('Order placed', 138, 278, label(accent)),
        `<path d="M212 290H74" stroke="${accent}" stroke-width="2" stroke-dasharray="6 4" fill="none"/>`,
        `<path d="M70 290l10 -6v12z" fill="${accent}"/>`,
        '</g>',
        '<g class="i" style="animation-delay:2650ms">',
        box(137, 306, 150),
        writer.text('Lock released', 212, 329, label(fg)),
        '</g>',
        '<g class="i" style="animation-delay:3120ms">',
        ...step(4, 389),
        box(116, 372, 192),
        writer.text('B’s turn, 0 available', 212, 395, label(fg)),
        '</g>',
        '<g class="i" style="animation-delay:3590ms">',
        writer.text('Refused,', 286, 426, label(fg, { weight: theme.weight.strong })),
        writer.text('0 available', 286, 448, label(fg, { weight: theme.weight.strong })),
        `<path d="M212 460H350" stroke="${fg}" stroke-width="2" stroke-dasharray="6 4" fill="none"/>`,
        `<path d="M354 460l-10 -6v12z" fill="${fg}"/>`,
        '</g>',
    ];
    return {
        title: raceTitle,
        svg: frame({ width, height }, raceTitle, style, [writer.defs(), ...body]),
        width,
        height,
        labels: writer.labels,
    };
};
