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
const height = 200;

const stages = ['Engineer', 'Tech lead', 'Manager'] as const;

/** How long the two lines take to draw, in milliseconds, which each step's arrival is timed by. */
const span = 1500;

/** Steps placed across the image: first production code, tech lead, manager and now. */
type Steps = readonly [number, number, number, number];

/** When the lines reach a step, in milliseconds. */
const arrival = (steps: Steps, x: number): number =>
    Math.round((span * (x - steps[0])) / (steps[3] - steps[0]));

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
    /**
     * Where each step sits, a node's radius past where the stats band sets its figures, so each
     * stage label starts in line with the figure above it.
     */
    readonly steps: Steps;
}

const wide: Scale = {
    layout: 'wide',
    caption: 13,
    stage: 20,
    stroke: 2.5,
    node: 5,
    turn: 20,
    top: 20,
    stageY: 68,
    role: 88,
    code: 132,
    bottom: 168,
    closing: true,
    steps: [5, 289, 569, 793],
};

const phone: Scale = {
    layout: 'phone',
    caption: 30,
    stage: 36,
    stroke: 6,
    node: 11,
    turn: 24,
    top: 24,
    stageY: 80,
    role: 104,
    code: 146,
    bottom: 188,
    closing: false,
    steps: [11, 295, 575, 784],
};

const delay = (ms: number): string => `style="animation-delay:${ms}ms"`;

const layoutOf = (theme: Theme, palette: Palette, writer: Writer, scale: Scale): string[] => {
    const { fg, muted, accent } = palette;
    const { steps, turn } = scale;
    const start = steps[0];
    const end = steps[3];
    /** A caption at the start or the end of the timeline, fading in at a time. */
    const caption = (text: string, y: number, at: number, anchor: 'start' | 'end') =>
        writer.text(text, anchor === 'start' ? start - scale.node : width, y, {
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
        ...stages.map((stage, index) => {
            const x = steps[index] ?? start;
            return writer.text(stage, x - scale.node, scale.stageY, {
                face: 'sans',
                size: scale.stage,
                weight: theme.weight.strong,
                color: fg,
                layout: scale.layout,
                attributes: `class="f" ${delay(arrival(steps, x))}`,
            });
        }),
        `<g fill="none" stroke-width="${scale.stroke}" stroke-linecap="round">`,
        `<path class="d" pathLength="1" stroke="${accent}" d="M${start} ${scale.role}H${end}"/>`,
        // The line of code grows out of the first step's turn and rises into the last.
        `<path class="d" pathLength="1" stroke="${fg}" d="M${start + turn} ${scale.code}H${end - turn}"/>`,
        // Each step turns back down into the line of code, and the last turns the other way to meet its end.
        ...steps.map((x, index) => {
            const way = index === steps.length - 1 ? -turn : turn;
            const d = `M${x} ${scale.role}V${scale.code - turn}Q${x} ${scale.code} ${x + way} ${scale.code}`;
            return `<path class="u" pathLength="1" stroke="${fg}" ${delay(arrival(steps, x) + 100)} d="${d}"/>`;
        }),
        '</g>',
        ...steps.map((x, index) => {
            const last = index === steps.length - 1;
            const radius = last ? scale.node * 1.4 : scale.node;
            return `<circle class="k" ${delay(arrival(steps, x))} cx="${x}" cy="${scale.role}" r="${n(radius)}" fill="${accent}"/>`;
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
