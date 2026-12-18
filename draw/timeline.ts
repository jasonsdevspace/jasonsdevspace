import { baseStyle, type Drawn, frame, Writer } from './svg.ts';
import type { Palette, Theme } from './tokens.ts';

/*
 * The career timeline under the Projects section, drawn as a git graph: a main line of code running down
 * the Engineer lane from 20+ years ago to now, a tech lead branch that forks off and merges back,
 * and a manager branch that merges into the code twice and is still open. Each commit is labeled
 * in a column to the right, joined to its node by a dotted leader. It is drawn once at one size,
 * tall and narrow, so a phone shows it as a page does, and the main line draws down once with each
 * commit arriving as the line reaches it.
 */

export const timelineTitle =
    'A git graph of a career from engineer to tech lead, mentoring, to manager, hiring and setting roadmaps, its code line unbroken for 20+ years to now';

const width = 400;
const height = 528;

/**
 * The lanes' centers. Each header is set at the reading size and centered on its lane, with the
 * same gap between neighbors, and the first starts at the image's edge.
 */
const lanes = { engineer: 40, lead: 131, manager: 222 } as const;
type Lane = keyof typeof lanes;

/** Where each label starts: the column right of the lanes that fits the longest at the edge. */
const column = 236;

/** Where the start caption ends, inside the image's right edge. */
const captionEnd = 396.5;

/** The labels' size, 14 pixels when a phone draws the image 308 wide, and the start caption's. */
const labelSize = 18.2;
const captionSize = 16;

/** The headers' baseline, which the start caption shares, and where the main line starts and ends. */
const headerY = 30;
const mainTop = 44;
const nowY = 480;
/** Where the manager branch ends, past now, so it reads as still open. */
const openEnd = 516;

/** The commits, top to bottom, each on its lane. */
const commits: readonly { readonly label: string; readonly lane: Lane; readonly y: number }[] = [
    { label: 'first prod code', lane: 'engineer', y: 92 },
    { label: 'full stack', lane: 'engineer', y: 128 },
    { label: 'lead + code', lane: 'lead', y: 176 },
    { label: 'mentoring', lane: 'lead', y: 212 },
    { label: 'shipped', lane: 'engineer', y: 268 },
    { label: 'eng · QA · UX', lane: 'manager', y: 304 },
    { label: 'hiring · 1:1s', lane: 'manager', y: 340 },
    { label: 'still coding', lane: 'engineer', y: 392 },
    { label: 'roadmaps', lane: 'manager', y: 428 },
    { label: 'now', lane: 'engineer', y: nowY },
];

const node = 7;
const nowNode = 9;

/** How long the main line takes to draw, in milliseconds, which every arrival is timed by. */
const span = 1600;

/** When the main line reaches a height, in milliseconds. */
const reach = (y: number): number => Math.round((span * (y - mainTop)) / (nowY - mainTop));

/** A cubic step from one lane to another, leaving downward and arriving downward. */
const curve = (from: number, to: number, y: number, rise: number): string =>
    `C${from} ${y + 24} ${to} ${y + rise - 24} ${to} ${y + rise}`;

const style = [
    '@keyframes draw{from{stroke-dashoffset:1}}',
    '@keyframes pop{from{transform:scale(0)}}',
    '@keyframes fade{from{opacity:0}}',
    '.d{stroke-dasharray:1;animation:draw linear backwards}',
    '.k{transform-box:fill-box;transform-origin:center;animation:pop 250ms cubic-bezier(0.2,0,0,1) backwards}',
    '.f{animation:fade 300ms cubic-bezier(0.2,0,0,1) backwards}',
    // The phone switch is left out, since the timeline has one layout.
    ...baseStyle.slice(1),
];

/** A line that draws from one height to another at the main line's pace. */
const branch = (d: string, from: number, to: number, stroke: string): string =>
    `<path class="d" pathLength="1" stroke="${stroke}" style="animation-duration:${reach(to) - reach(from)}ms;animation-delay:${reach(from)}ms" d="${d}"/>`;

const delay = (ms: number): string => `style="animation-delay:${ms}ms"`;

export const drawTimeline = (theme: Theme, palette: Palette): Drawn => {
    const writer = new Writer();
    const { fg, muted, accent, line } = palette;
    const { engineer, lead, manager } = lanes;
    const headers = (
        [
            ['Engineer', engineer],
            ['Tech lead', lead],
            ['Manager', manager],
        ] as const
    ).map(([name, x]) =>
        writer.text(name, x, headerY, {
            face: 'sans',
            size: labelSize,
            weight: theme.weight.strong,
            anchor: 'middle',
            color: fg,
            layout: 'only',
            attributes: 'class="f"',
        })
    );
    // The start caption sits on the headers' row, set to end at the image's right side, so it
    // clears "Manager" at a phone's size.
    const caption = writer.text('20+ years ago', captionEnd, headerY, {
        face: 'mono',
        anchor: 'end',
        size: captionSize,
        weight: theme.weight.normal,
        color: muted,
        layout: 'only',
        marker: true,
        attributes: 'class="f"',
    });
    const lines = [
        '<g fill="none" stroke-width="3" stroke-linecap="round">',
        branch(`M${engineer} ${mainTop}V${nowY}`, mainTop, nowY, fg),
        branch(
            `M${engineer} 128${curve(engineer, lead, 128, 40)}V212${curve(lead, engineer, 212, 56)}`,
            128,
            268,
            accent
        ),
        branch(`M${lead} 212${curve(lead, manager, 212, 40)}V${openEnd}`, 212, openEnd, accent),
        branch(`M${manager} 340${curve(manager, engineer, 340, 52)}`, 340, 392, accent),
        branch(`M${manager} 428${curve(manager, engineer, 428, 52)}`, 428, nowY, accent),
        '</g>',
    ];
    const marks = commits.flatMap(({ label, lane, y }) => {
        const x = lanes[lane];
        const last = y === nowY;
        const radius = last ? nowNode : node;
        const leaderStart = x + radius + 5;
        const leaderEnd = column - 8;
        return [
            `<circle class="k" ${delay(reach(y))} cx="${x}" cy="${y}" r="${radius}" fill="${lane === 'engineer' ? fg : accent}"/>`,
            `<g class="f" ${delay(reach(y) + 100)}>`,
            // A leader is drawn only where there is room for one, so a node beside its label has none.
            ...(leaderEnd - leaderStart >= 6
                ? [
                      `<path d="M${leaderStart} ${y}H${leaderEnd}" stroke="${line}" stroke-width="1.5" stroke-dasharray="2 6"/>`,
                  ]
                : []),
            writer.text(label, column, y + 6.4, {
                face: 'mono',
                size: labelSize,
                weight: last ? theme.weight.strong : theme.weight.normal,
                color: fg,
                layout: 'only',
                marker: last,
            }),
            '</g>',
        ];
    });
    return {
        title: timelineTitle,
        svg: frame({ width, height }, timelineTitle, style, [
            writer.defs(),
            ...headers,
            caption,
            ...lines,
            ...marks,
        ]),
        width,
        height,
        labels: writer.labels,
    };
};
