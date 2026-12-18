import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { contrast, over } from '../draw/color.ts';
import { drawCommand, type Image } from '../draw/images.ts';
import type { Palette } from '../draw/tokens.ts';

/*
 * The checks the drawings' tests run, each over drawn images or the README's text, so a test can
 * hold the real ones to a rule and prove each check fails on a broken copy. Each returns its
 * problems, one line each, and an empty list when the rule holds.
 */

/** The grounds each theme's image is shown on: GitHub's light page, and its dark, dimmed and dark high contrast pages. */
export const groundsOf = { light: ['#ffffff'], dark: ['#0d1117', '#212830', '#010409'] } as const;

/**
 * The width of the README's column on a 390 pixel wide phone, measured on the live profile page:
 * the screen less 41 pixels of GitHub's margin, padding and border on each side.
 */
export const phoneImageWidth = 390 - 2 * 41;

/**
 * The smallest a label may be drawn. On a phone it goes by what the label does: meaning to read, or
 * a marker. A wide layout holds every label to the marker's floor.
 */
export const floors = { meaning: 14, marker: 12 } as const;

/** Every committed image that differs from what the script draws, or is missing. */
export const drift = (images: readonly Image[], root: string): string[] =>
    images
        .filter((image) => {
            const path = resolve(root, image.file);
            return !existsSync(path) || readFileSync(path, 'utf8') !== image.svg;
        })
        .map(
            (image) =>
                `${image.file} is not what the drawing script draws, so run \`${drawCommand}\` and commit the result`
        );

/** An element's attributes by name, from its opening tag. */
const attributesOf = (tag: string): Map<string, string> =>
    new Map(
        [...tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)].map((match) => [match[1] ?? '', match[2] ?? ''])
    );

/** A box across an image, from its left and top to its right and bottom. */
interface Box {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}

const boxOfPoints = (points: readonly (readonly [number, number])[]): Box | undefined =>
    points.length === 0
        ? undefined
        : {
              left: Math.min(...points.map(([x]) => x)),
              top: Math.min(...points.map(([, y]) => y)),
              right: Math.max(...points.map(([x]) => x)),
              bottom: Math.max(...points.map(([, y]) => y)),
          };

/** The points a path's data passes through or bends toward, for the box it sits in. */
const pathPoints = (d: string): [number, number][] => {
    const points: [number, number][] = [];
    let [x, y] = [0, 0];
    for (const [, command = '', rest = ''] of d.matchAll(/([MLHVCQZmlhvz])([^MLHVCQZmlhvz]*)/g)) {
        const values = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
        const relative = command === command.toLowerCase();
        const step = command.toUpperCase() === 'H' || command.toUpperCase() === 'V' ? 1 : 2;
        for (let index = 0; index + step <= values.length; index += step) {
            const [a = 0, b = 0] = values.slice(index, index + step);
            if (command.toUpperCase() === 'H') x = relative ? x + a : a;
            else if (command.toUpperCase() === 'V') y = relative ? y + a : a;
            else [x, y] = relative ? [x + a, y + b] : [a, b];
            points.push([x, y]);
        }
    }
    return points;
};

/**
 * The box an element sits in: a rect's, a circle's, a path's, or the point a run of glyphs starts
 * from, which is all a check of what lies under it needs.
 */
const boxOf = (attributes: Map<string, string>, name: string): Box | undefined => {
    const number = (key: string): number => Number(attributes.get(key) ?? 0);
    if (name === 'rect')
        return {
            left: number('x'),
            top: number('y'),
            right: number('x') + number('width'),
            bottom: number('y') + number('height'),
        };
    if (name === 'circle')
        return {
            left: number('cx') - number('r'),
            top: number('cy') - number('r'),
            right: number('cx') + number('r'),
            bottom: number('cy') + number('r'),
        };
    if (name === 'path') return boxOfPoints(pathPoints(attributes.get('d') ?? ''));
    const at = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(attributes.get('transform') ?? '');
    return at ? boxOfPoints([[Number(at[1]), Number(at[2])]]) : undefined;
};

const overlaps = (first: Box, second: Box): boolean =>
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom;

/** A paint in an SVG: its tag, color and opacity, where it sits, and its place in the drawing order. */
interface Paint {
    readonly tag: string;
    readonly color: string;
    readonly opacity: number;
    readonly box: Box | undefined;
    readonly order: number;
    readonly paint: 'fill' | 'stroke';
}

/** Every element in an SVG that fills or strokes with a color, with its opacity for that paint. */
const paintsOf = (svg: string): Paint[] =>
    [...svg.matchAll(/<(?!\/)([a-zA-Z]+)\b[^>]*>/g)].flatMap((match, order) => {
        const attributes = attributesOf(match[0]);
        const whole = Number(attributes.get('opacity') ?? 1);
        const box = boxOf(attributes, match[1] ?? '');
        return (['fill', 'stroke'] as const).flatMap((paint) => {
            const color = attributes.get(paint);
            if (!color?.startsWith('#')) return [];
            const own = Number(attributes.get(`${paint}-opacity`) ?? 1);
            return [{ tag: match[0].slice(0, 80), color, opacity: own * whole, box, order, paint }];
        });
    });

/**
 * The bands in an SVG: shapes filled with a color laid at part opacity, which change the ground
 * of whatever is drawn over them and fade whatever is drawn under them.
 */
const bandsOf = (svg: string): Paint[] =>
    paintsOf(svg).filter(
        (paint) =>
            paint.paint === 'fill' &&
            paint.tag.startsWith('<rect') &&
            paint.opacity < 1 &&
            paint.box !== undefined
    );

/**
 * What a paint shows as and what it is measured against on one ground: the ground itself, or a
 * band across it, laid over the paint when the band is drawn later and under it when earlier.
 */
const seenOn = (paint: Paint, ground: string, band: Paint | undefined): [string, string] => {
    if (band === undefined) return [over(paint.color, ground, paint.opacity), ground];
    const banded = over(band.color, ground, band.opacity);
    return band.order > paint.order
        ? [over(band.color, over(paint.color, ground, paint.opacity), band.opacity), banded]
        : [over(paint.color, banded, paint.opacity), banded];
};

/**
 * Every line and shape whose color falls under 3 to 1 on a ground its theme shows on, its opacity
 * laid over that ground, and on any band it crosses, faded by the band when the band is drawn
 * over it. The line color is the one left out, since the decisions keep it for what carries no
 * meaning, and text on the accent is held to the accent it sits on.
 */
export const lowContrast = (
    svg: string,
    palette: Palette,
    grounds: readonly string[]
): string[] => {
    const bands = bandsOf(svg);
    return paintsOf(svg).flatMap((paint) => {
        const { tag, color, box } = paint;
        if (color === palette.line) return [];
        if (color === palette['on-accent']) {
            const ratio = contrast(color, palette.accent);
            return ratio >= 4.5
                ? []
                : [`${color} on the accent at ${ratio.toFixed(2)} to 1: ${tag}`];
        }
        const crossed = bands.filter(
            (band) =>
                band !== paint &&
                box !== undefined &&
                band.box !== undefined &&
                overlaps(box, band.box)
        );
        return grounds.flatMap((ground) =>
            [undefined, ...crossed].flatMap((band) => {
                const [seen, behind] = seenOn(paint, ground, band);
                const ratio = contrast(seen, behind);
                const where = band === undefined ? ground : `a band over ${ground}`;
                return ratio >= 3
                    ? []
                    : [`${color} on ${where} at ${ratio.toFixed(2)} to 1: ${tag}`];
            })
        );
    });
};

/** Every label whose text falls under 4.5 to 1 on a ground its theme shows on, or on a band it sits in. */
export const lowTextContrast = (image: Image, palette: Palette): string[] => {
    const bands = bandsOf(image.svg);
    return image.labels.flatMap((label) => {
        if (label.color === palette['on-accent']) {
            const ratio = contrast(label.color, palette.accent);
            return ratio >= 4.5
                ? []
                : [`"${label.text}" on the accent at ${ratio.toFixed(2)} to 1`];
        }
        const crossed = bands.filter((band) => band.box !== undefined && overlaps(label, band.box));
        return groundsOf[image.scheme].flatMap((ground) =>
            [ground, ...crossed.map((band) => over(band.color, ground, band.opacity))].flatMap(
                (behind) => {
                    const ratio = contrast(label.color, behind);
                    return ratio >= 4.5
                        ? []
                        : [`"${label.text}" on ${behind} at ${ratio.toFixed(2)} to 1`];
                }
            )
        );
    });
};

/**
 * Every label a 390 pixel wide phone draws under its floor, 14 pixels for meaning and 12 for a
 * marker: the phone layout of an image that has one, and the only layout of one that does not,
 * each scaled to the width the image is drawn at.
 */
export const smallLabels = (image: Image): string[] => {
    const drawnAt = Math.min(image.width, phoneImageWidth);
    const shown = image.labels.filter((label) =>
        image.phoneAt === undefined ? label.layout === 'only' : label.layout === 'phone'
    );
    return shown
        .map((label) => ({ label, pixels: (label.size * drawnAt) / image.width }))
        .filter(({ label, pixels }) => pixels < floors[label.kind])
        .map(
            ({ label, pixels }) =>
                `"${label.text}" at ${pixels.toFixed(2)} pixels in ${image.file}, under the ${floors[label.kind]} a ${label.kind} label needs`
        );
};

/**
 * Every label of a wide layout drawn under 12 pixels at the narrowest width that shows it, which
 * is the width its phone layout stops at.
 */
export const smallWideLabels = (image: Image): string[] => {
    const { phoneAt } = image;
    if (phoneAt === undefined) return [];
    return image.labels
        .filter((label) => label.layout === 'wide')
        .map((label) => ({ label, pixels: (label.size * phoneAt) / image.width }))
        .filter(({ pixels }) => pixels < floors.marker)
        .map(
            ({ label, pixels }) =>
                `"${label.text}" at ${pixels.toFixed(2)} pixels in ${image.file}, under the ${floors.marker} a wide layout needs`
        );
};

/** Every label whose glyphs run past an edge of its image. */
export const labelsOutside = (image: Image): string[] =>
    image.labels
        .filter(
            (label) =>
                label.left < 0 ||
                label.right > image.width ||
                label.top < 0 ||
                label.bottom > image.height
        )
        .map(
            (label) =>
                `"${label.text}" runs from ${label.left.toFixed(1)} to ${label.right.toFixed(1)} across and ${label.top.toFixed(1)} to ${label.bottom.toFixed(1)} down in ${image.file}`
        );

/** Milliseconds from a CSS time. */
const msOf = (time: string): number =>
    time.endsWith('ms') ? Number.parseFloat(time) : Number.parseFloat(time) * 1000;

/**
 * When an SVG's last animation ends, in milliseconds: each class's duration and delay from its
 * rule, with a duration or a delay an element sets for itself in its style.
 */
export const lastFrameAt = (svg: string): number => {
    const rules = new Map<string, { duration: number; delay: number }>();
    for (const match of svg.matchAll(/((?:\.[\w-]+,?)+)\{[^}]*?animation:([^;}]*)/g)) {
        const [duration = '0ms', delay = '0ms'] = [
            ...(match[2] ?? '').matchAll(/\b[\d.]+m?s\b/g),
        ].map((time) => time[0]);
        for (const name of (match[1] ?? '').split(',').map((each) => each.replace(/^\./, '')))
            rules.set(name, { duration: msOf(duration), delay: msOf(delay) });
    }
    let last = 0;
    for (const match of svg.matchAll(/<[a-zA-Z]+\b[^>]*\sclass="([^"]+)"[^>]*>/g)) {
        const own = /animation-delay:\s*([\d.]+m?s)/.exec(match[0])?.[1];
        const length = /animation-duration:\s*([\d.]+m?s)/.exec(match[0])?.[1];
        for (const name of (match[1] ?? '').split(/\s+/)) {
            const rule = rules.get(name);
            if (rule)
                last = Math.max(
                    last,
                    (own === undefined ? rule.delay : msOf(own)) +
                        (length === undefined ? rule.duration : msOf(length))
                );
        }
    }
    return last;
};

/** Every way an SVG's motion fails to play once, hold its last frame and stand still under reduced motion. */
export const motionProblems = (svg: string): string[] => [
    ...(/@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/.test(svg)
        ? []
        : ['no rule that stills every animation under reduced motion']),
    ...[...svg.matchAll(/animation:(?!none)[^;}]*/g)]
        .filter(
            (match) => /infinite|alternate|\s\d+\s*$/.test(match[0]) || !/backwards/.test(match[0])
        )
        .map(
            (match) => `an animation that does not play once and hold its last frame: ${match[0]}`
        ),
];

/** Every shape that paints the whole image in one color, which would hide the page behind it. */
export const solidGrounds = (svg: string): string[] => {
    const view = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
    return [...svg.matchAll(/<rect\b[^>]*>/g)]
        .map((match) => attributesOf(match[0]))
        .filter(
            (attributes) =>
                (attributes.get('fill') ?? '').startsWith('#') &&
                attributes.get('width') === view?.[1] &&
                attributes.get('height') === view?.[2]
        )
        .map((attributes) => `a solid ground in ${attributes.get('fill') ?? ''}`);
};

/** The alt text of the README image drawn from a file, or nothing when the README shows none. */
export const altFor = (markdown: string, source: string): string | undefined =>
    [...markdown.matchAll(/<img\b[^>]*>/gi)]
        .map((match) => attributesOf(match[0]))
        .find((attributes) => attributes.get('src') === source)
        ?.get('alt');

/** Every problem with an alt text meant as one sentence under 150 characters. */
export const altProblems = (alt: string | undefined): string[] => {
    if (alt === undefined || alt.trim() === '') return ['no alt text'];
    return [
        ...(alt.length < 150 ? [] : [`${alt.length} characters, where fewer than 150 fit`]),
        ...(/[.!?]\s+\S/.test(alt) ? ['more than one sentence'] : []),
    ];
};
