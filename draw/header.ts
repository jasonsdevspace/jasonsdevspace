import { baseStyle, type Drawn, frame, phoneWidth, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The header card: the title, the name, the pitch, a lead and a build branch merging into one node,
 * and the facts row. It is drawn wide for a page and again with larger type for a phone, and the
 * media query inside the image shows one or the other by the width it is drawn at.
 */

export const headerTitle =
    'Jason Poteet, Engineering Leader · Staff Software Engineer. I lead teams and still ship code. Enterprise eCommerce, data platforms, startups, U.S. Air Force veteran.';

const width = 800;
const height = 368;

/** The weight the name is set in, heavier than any heading, as a card's one title. */
const nameWeight = 700;

const style = [
    ...baseStyle,
    '@keyframes rise{from{opacity:0;transform:translateY(8px)}}',
    '@keyframes draw{from{stroke-dashoffset:1}}',
    '@keyframes pop{from{transform:scale(0)}}',
    '@keyframes fade{from{opacity:0}}',
    '.e{animation:fade 300ms cubic-bezier(0.2,0,0,1) 0ms backwards}',
    '.n{animation:rise 400ms cubic-bezier(0.2,0,0,1) 0ms backwards}',
    '.c{animation:rise 400ms cubic-bezier(0.2,0,0,1) 200ms backwards}',
    '.f{animation:fade 250ms cubic-bezier(0.2,0,0,1) 1100ms backwards}',
    '.b{stroke-dasharray:1;animation:draw 750ms cubic-bezier(0.2,0,0,1) 600ms backwards}',
    '.k{transform-box:fill-box;transform-origin:center;animation:pop 250ms cubic-bezier(0.2,0,0,1) 1300ms backwards}',
    '.s{stroke-dasharray:1;animation:draw 250ms cubic-bezier(0.2,0,0,1) 1350ms backwards}',
    '.l{animation:fade 300ms cubic-bezier(0.2,0,0,1) 600ms backwards}',
];

/** How far the wide layout sits down the card, so the height a phone needs pads it evenly. */
const wideTop = 42;

/** The phone layout's inset from the card's left edge. */
const inset = 32;

/** The phone's reading size, 14 pixels in a 308 pixel column. */
const phoneText = 36.4;

export const drawHeader = (theme: Theme, palette: Palette): Drawn => {
    const writer = new Writer();
    const { fg, muted, accent, line } = palette;
    const medium = theme.weight.medium;
    const normal = theme.weight.normal;
    const y = (value: number): number => value + wideTop;
    const wide = [
        '<g class="W">',
        writer.text('ENGINEERING LEADER · STAFF SOFTWARE ENGINEER', 38, y(46), {
            face: 'mono',
            size: 11,
            weight: normal,
            tracking: 0.2,
            color: muted,
            layout: 'wide',
            attributes: 'class="e"',
        }),
        writer.text('Jason Poteet', 38, y(104), {
            face: 'sans',
            size: 50,
            weight: nameWeight,
            tracking: -0.02,
            color: fg,
            layout: 'wide',
            attributes: 'class="n"',
        }),
        writer.text('I lead teams and still ship code.', 38, y(142), {
            face: 'sans',
            size: 18,
            weight: medium,
            color: fg,
            layout: 'wide',
            attributes: 'class="c"',
        }),
        '<g class="l">',
        ...(
            [
                ['lead', 180.2],
                ['build', 206.2],
            ] as const
        ).map(([word, at]) =>
            writer.text(word, 74, y(at), {
                face: 'mono',
                size: 12,
                weight: normal,
                anchor: 'end',
                color: muted,
                layout: 'wide',
            })
        ),
        '</g>',
        '<g fill="none" stroke-width="2.5" stroke-linecap="round">',
        `<path class="b" pathLength="1" stroke="${accent}" d="M86 ${y(176)}H178C201 ${y(176)} 201 ${y(189)} 224 ${y(189)}"/>`,
        `<path class="b" pathLength="1" stroke="${fg}" d="M86 ${y(202)}H178C201 ${y(202)} 201 ${y(189)} 224 ${y(189)}"/>`,
        `<path class="s" pathLength="1" stroke="${fg}" d="M234 ${y(189)}H318"/>`,
        '</g>',
        `<circle class="k" cx="229" cy="${y(189)}" r="5" fill="${accent}"/>`,
        writer.text(
            'Enterprise eCommerce · Data platforms · Startups · U.S. Air Force veteran',
            38,
            y(246),
            {
                face: 'mono',
                size: 12,
                weight: normal,
                color: muted,
                layout: 'wide',
                attributes: 'class="f"',
            }
        ),
        '</g>',
    ];
    // The phone sets the facts in the sans face, the only way the row fits two lines at a reading size.
    const phone = [
        '<g class="N">',
        '<g class="e">',
        ...(
            [
                ['ENGINEERING LEADER', 64],
                ['STAFF SOFTWARE ENGINEER', 108],
            ] as const
        ).map(([words, at]) =>
            writer.text(words, inset, at, {
                face: 'mono',
                size: phoneText,
                weight: normal,
                color: muted,
                layout: 'phone',
            })
        ),
        '</g>',
        writer.text('Jason Poteet', inset, 188, {
            face: 'sans',
            size: 68,
            weight: nameWeight,
            tracking: -0.02,
            color: fg,
            layout: 'phone',
            attributes: 'class="n"',
        }),
        '<g class="l">',
        ...(
            [
                ['lead', 150],
                ['build', 188],
            ] as const
        ).map(([word, at]) =>
            writer.text(word, 600, at, {
                face: 'mono',
                size: phoneText,
                weight: normal,
                anchor: 'end',
                color: muted,
                layout: 'phone',
            })
        ),
        '</g>',
        '<g fill="none" stroke-width="6" stroke-linecap="round">',
        `<path class="b" pathLength="1" stroke="${accent}" d="M614 137.5H652C676 137.5 676 156.5 700 156.5"/>`,
        `<path class="b" pathLength="1" stroke="${fg}" d="M614 175.5H652C676 175.5 676 156.5 700 156.5"/>`,
        `<path class="s" pathLength="1" stroke="${fg}" d="M722 156.5H768"/>`,
        '</g>',
        `<circle class="k" cx="711" cy="156.5" r="11" fill="${accent}"/>`,
        writer.text('I lead teams and still ship code.', inset, 242, {
            face: 'sans',
            size: phoneText,
            weight: medium,
            color: fg,
            layout: 'phone',
            attributes: 'class="c"',
        }),
        '<g class="f">',
        ...(
            [
                ['Enterprise eCommerce · Data platforms', 294],
                ['Startups · U.S. Air Force veteran', 340],
            ] as const
        ).map(([words, at]) =>
            writer.text(words, inset, at, {
                face: 'sans',
                size: phoneText,
                weight: normal,
                color: muted,
                layout: 'phone',
            })
        ),
        '</g>',
        '</g>',
    ];
    const card = [
        '<defs>',
        `<pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${line}" stroke-opacity="0.4"/></pattern>`,
        '<radialGradient id="rg" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#fff"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>',
        `<mask id="fm"><rect width="${width}" height="${height}" fill="url(#rg)"/></mask>`,
        '</defs>',
        `<rect width="${width}" height="${height}" fill="url(#g)" mask="url(#fm)"/>`,
        `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${theme.radiusLarge}" fill="none" stroke="${line}" vector-effect="non-scaling-stroke"/>`,
    ];
    return {
        title: headerTitle,
        svg: frame({ width, height }, headerTitle, style, [
            writer.defs(),
            ...card,
            ...wide,
            ...phone,
        ]),
        width,
        height,
        labels: writer.labels,
        phoneAt: phoneWidth,
    };
};
