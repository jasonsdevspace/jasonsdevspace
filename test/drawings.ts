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

/** The smallest a phone may draw a label, by what it does: meaning to read, or a marker. */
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

/** Every element in an SVG that fills or strokes with a color, with its opacity for that paint. */
const paintsOf = (svg: string): { tag: string; color: string; opacity: number }[] =>
    [...svg.matchAll(/<(?!\/)[a-zA-Z]+\b[^>]*>/g)].flatMap((match) => {
        const attributes = attributesOf(match[0]);
        const whole = Number(attributes.get('opacity') ?? 1);
        return (['fill', 'stroke'] as const).flatMap((paint) => {
            const color = attributes.get(paint);
            if (!color?.startsWith('#')) return [];
            const own = Number(attributes.get(`${paint}-opacity`) ?? 1);
            return [{ tag: match[0].slice(0, 80), color, opacity: own * whole }];
        });
    });

/**
 * Every line and shape whose color falls under 3 to 1 on a ground its theme shows on, its opacity
 * laid over that ground. The line color is the one left out, since the decisions keep it for what
 * carries no meaning, and text on the accent is held to the accent it sits on.
 */
export const lowContrast = (svg: string, palette: Palette, grounds: readonly string[]): string[] =>
    paintsOf(svg).flatMap(({ tag, color, opacity }) => {
        if (color === palette.line) return [];
        if (color === palette['on-accent']) {
            const ratio = contrast(color, palette.accent);
            return ratio >= 4.5
                ? []
                : [`${color} on the accent at ${ratio.toFixed(2)} to 1: ${tag}`];
        }
        return grounds.flatMap((ground) => {
            const seen = over(color, ground, opacity);
            const ratio = contrast(seen, ground);
            return ratio >= 3 ? [] : [`${color} on ${ground} at ${ratio.toFixed(2)} to 1: ${tag}`];
        });
    });

/** Every label whose text falls under 4.5 to 1 on a ground its theme shows on. */
export const lowTextContrast = (image: Image, palette: Palette): string[] =>
    image.labels.flatMap((label) => {
        const grounds =
            label.color === palette['on-accent'] ? [palette.accent] : groundsOf[image.scheme];
        return grounds.flatMap((ground) => {
            const ratio = contrast(label.color, ground);
            return ratio >= 4.5 ? [] : [`"${label.text}" on ${ground} at ${ratio.toFixed(2)} to 1`];
        });
    });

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

/** Every figure of decisions the README gives that is not the count. */
export const decisionFigures = (markdown: string, count: number): string[] => {
    const figures = [...markdown.matchAll(/\b(\d+)\s+decisions\b/g)].map((match) =>
        Number(match[1])
    );
    return [
        ...(figures.length === 0 ? ['no figure of decisions'] : []),
        ...figures
            .filter((figure) => figure !== count)
            .map((figure) => `${figure} decisions, where the records count ${count}`),
    ];
};

/** Every problem with an alt text meant as one sentence under 150 characters. */
export const altProblems = (alt: string | undefined): string[] => {
    if (alt === undefined || alt.trim() === '') return ['no alt text'];
    return [
        ...(alt.length < 150 ? [] : [`${alt.length} characters, where fewer than 150 fit`]),
        ...(/[.!?]\s+\S/.test(alt) ? ['more than one sentence'] : []),
    ];
};
