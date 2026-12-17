import { baseStyle, type Drawn, frame, type Layout, n, phoneWidth, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The career timeline under the stats band: the path from engineer to tech lead to manager, drawn
 * in the accent as the header draws its lead branch, over a line of code that runs the whole way,
 * with a line back down to code at each step. The two lines draw in together once, each step and
 * its label arriving as the line reaches it, and the last frame holds.
 */

export const timelineTitle =
    'A career timeline from first production code 20+ years ago through engineer, tech lead and manager to now, with a line back to code at each step';

const width = 800;
const height = 216;

/** Where each step sits across the image: first production code, tech lead, manager and now. */
const steps = [24, 290, 540, 776] as const;
const stages = ['Engineer', 'Tech lead', 'Manager'] as const;

/** How long the two lines take to draw, in milliseconds, which each step's arrival is timed by. */
const span = 1500;

const arrival = (x: number): number => Math.round((span * (x - steps[0])) / (steps[3] - steps[0]));

const style = [
    ...baseStyle,
    '@keyframes draw{from{stroke-dashoffset:1}}',
    '@keyframes pop{from{transform:scale(0)}}',
    '@keyframes fade{from{opacity:0}}',
    `.d{stroke-dasharray:1;animation:draw ${span}ms linear backwards}`,
    '.u{stroke-dasharray:1;animation:draw 250ms cubic-bezier(0.2,0,0,1) backwards}',
    '.k{transform-box:fill-box;transform-origin:center;animation:pop 250ms cubic-bezier(0.2,0,0,1) backwards}',
    '.f{animation:fade 300ms cubic-bezier(0.2,0,0,1) backwards}',
];

/** How one layout sets the timeline. */
interface Scale {
    readonly layout: Layout;
    readonly caption: number;
    readonly stage: number;
    readonly stroke: number;
    readonly node: number;
    /** The radius each step turns through as it meets the line of code. */
    readonly turn: number;
    readonly top: number;
    readonly stageY: number;
    readonly role: number;
    readonly code: number;
    readonly bottom: number;
    /** Whether the line of code is captioned at its end too, which a phone has no room for. */
    readonly closing: boolean;
}

const wide: Scale = {
    layout: 'wide',
    caption: 13,
    stage: 20,
    stroke: 2.5,
    node: 5,
    turn: 20,
    top: 44,
    stageY: 92,
    role: 112,
    code: 156,
    bottom: 192,
    closing: true,
};

const phone: Scale = {
    layout: 'phone',
    caption: 30,
    stage: 36,
    stroke: 6,
    node: 11,
    turn: 24,
    top: 40,
    stageY: 96,
    role: 120,
    code: 162,
    bottom: 204,
    closing: false,
};

const delay = (ms: number): string => `style="animation-delay:${ms}ms"`;

const layoutOf = (theme: Theme, palette: Palette, writer: Writer, scale: Scale): string[] => {
    const { fg, muted, accent } = palette;
    const end = steps[3];
    const edge = end + scale.node;
    /** A caption at the start or the end of the timeline, fading in at a time. */
    const caption = (text: string, y: number, at: number, anchor: 'start' | 'end') =>
        writer.text(text, anchor === 'start' ? steps[0] : edge, y, {
            face: 'mono',
            size: scale.caption,
            weight: theme.weight.normal,
            anchor,
            color: muted,
            layout: scale.layout,
            attributes: `class="f" ${delay(at)}`,
        });
    return [
        caption('20+ years ago', scale.top, 0, 'start'),
        caption('now', scale.top, span, 'end'),
        ...stages.map((stage, index) =>
            writer.text(stage, steps[index] ?? 0, scale.stageY, {
                face: 'sans',
                size: scale.stage,
                weight: theme.weight.strong,
                color: fg,
                layout: scale.layout,
                attributes: `class="f" ${delay(arrival(steps[index] ?? 0))}`,
            })
        ),
        `<g fill="none" stroke-width="${scale.stroke}" stroke-linecap="round">`,
        `<path class="d" pathLength="1" stroke="${accent}" d="M${steps[0]} ${scale.role}H${end}"/>`,
        `<path class="d" pathLength="1" stroke="${fg}" d="M${steps[0]} ${scale.code}H${end}"/>`,
        // Each step turns back down into the line of code, and the last meets it where both end.
        ...steps.map((x, index) => {
            const turn = index === steps.length - 1 ? 0 : scale.turn;
            const d =
                turn === 0
                    ? `M${x} ${scale.role}V${scale.code}`
                    : `M${x} ${scale.role}V${scale.code - turn}Q${x} ${scale.code} ${x + turn} ${scale.code}`;
            return `<path class="u" pathLength="1" stroke="${fg}" ${delay(arrival(x) + 100)} d="${d}"/>`;
        }),
        '</g>',
        ...steps.map((x, index) => {
            const last = index === steps.length - 1;
            const radius = last ? scale.node * 1.4 : scale.node;
            return `<circle class="k" ${delay(arrival(x))} cx="${x}" cy="${scale.role}" r="${n(radius)}" fill="${accent}"/>`;
        }),
        caption('first production code', scale.bottom, 200, 'start'),
        ...(scale.closing ? [caption('still shipping code', scale.bottom, span + 200, 'end')] : []),
    ];
};

export const drawTimeline = (theme: Theme, palette: Palette): Drawn => {
    const writer = new Writer();
    const body = [
        '<g class="W">',
        ...layoutOf(theme, palette, writer, wide),
        '</g>',
        '<g class="N">',
        ...layoutOf(theme, palette, writer, phone),
        '</g>',
    ];
    return {
        title: timelineTitle,
        svg: frame({ width, height }, timelineTitle, style, [writer.defs(), ...body]),
        width,
        height,
        labels: writer.labels,
        phoneAt: phoneWidth,
    };
};
