import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { create, type Font } from 'fontkit';

/*
 * Text drawn as outlines, since an image on a GitHub page loads no web font. The faces are the
 * portfolio's own, Inter and JetBrains Mono, read from the same packages the site serves them
 * from, set at the weight asked of each variable font and shaped with its kerning. Each glyph is
 * drawn once in an image and placed wherever it is used, so every reader sees the same letters at
 * the same width.
 */

const require = createRequire(import.meta.url);

/** The two faces a drawing sets text in. */
export type Face = 'sans' | 'mono';

const files: Record<Face, string> = {
    sans: '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
    mono: '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
};

const faces = new Map<Face, Font>();
const instances = new Map<string, Font>();

/** A face at a weight, each read and set once. */
const fontAt = (face: Face, weight: number): Font => {
    const key = `${face} ${weight}`;
    const known = instances.get(key);
    if (known) return known;
    let base = faces.get(face);
    if (!base) {
        const loaded = create(readFileSync(require.resolve(files[face])));
        if (!('layout' in loaded)) throw new Error(`${files[face]} holds more than one font`);
        base = loaded;
        faces.set(face, base);
    }
    const font = base.getVariation({ wght: weight });
    instances.set(key, font);
    return font;
};

/** How a run of text is set. */
export interface Setting {
    readonly face: Face;
    readonly size: number;
    readonly weight: number;
    /** Space added after each letter, in ems, as CSS letter-spacing adds it. */
    readonly tracking?: number;
    /** Where x sits on the run: its start, its middle or its end, as SVG's text-anchor reads. */
    readonly anchor?: 'start' | 'middle' | 'end';
    /** Figures of one width, so a column of numbers lines up. */
    readonly tabular?: boolean;
}

/** A coordinate written to a tenth, which no screen draws finer at these sizes. */
export const at = (value: number): string => {
    const rounded = Math.round(value * 10) / 10;
    return Object.is(rounded, -0) ? '0' : String(rounded);
};

/** A glyph as a path at a size of 100, its baseline at 0, and a key naming it among all faces. */
export interface Glyph {
    readonly key: string;
    readonly d: string;
    /** How far the glyph reaches above and below its baseline, at a size of 100, downward positive. */
    readonly top: number;
    readonly bottom: number;
    /** How far the glyph's ink reaches right of its origin, at a size of 100. */
    readonly right: number;
}

/** A run of text set as glyphs, each placed along it at a size of 100, and its width in pixels. */
export interface Shaped {
    readonly placed: readonly { readonly glyph: Glyph; readonly x: number; readonly y: number }[];
    readonly width: number;
}

/** The unit the glyphs are drawn in: a size of 100, so a run scales each by its size over 100. */
export const em = 100;

/** A coordinate inside a glyph, to a hundredth of its size of 100. */
const fine = (value: number): string => {
    const rounded = Math.round(value * 100) / 100;
    return Object.is(rounded, -0) ? '0' : String(rounded);
};

const glyphs = new Map<string, Glyph>();

/** A run of text shaped with the face's kerning, its glyphs placed at a size of 100. */
export const shape = (text: string, setting: Setting): Shaped => {
    const font = fontAt(setting.face, setting.weight);
    const unit = em / font.unitsPerEm;
    const run = font.layout(text, setting.tabular === true ? ['tnum'] : []);
    const tracking = (setting.tracking ?? 0) * em;
    const placed: { glyph: Glyph; x: number; y: number }[] = [];
    let pen = 0;
    const missing = [...text].filter(
        (character) => !font.hasGlyphForCodePoint(character.codePointAt(0) ?? 0)
    );
    if (missing.length > 0)
        throw new Error(
            `The ${setting.face} face has no glyph for ${missing.join(' ')} in "${text}"`
        );
    run.glyphs.forEach((glyph, index) => {
        const position = run.positions[index];
        const key = `${setting.face}${setting.weight}.${glyph.id}`;
        let drawn = glyphs.get(key);
        if (!drawn) {
            const point = (px: number | undefined, py: number | undefined): string =>
                `${fine((px ?? 0) * unit)} ${fine(-(py ?? 0) * unit)}`;
            const parts = glyph.path.commands.map(({ command, args }) => {
                if (command === 'moveTo') return `M${point(args[0], args[1])}`;
                if (command === 'lineTo') return `L${point(args[0], args[1])}`;
                if (command === 'quadraticCurveTo')
                    return `Q${point(args[0], args[1])} ${point(args[2], args[3])}`;
                if (command === 'bezierCurveTo')
                    return `C${point(args[0], args[1])} ${point(args[2], args[3])} ${point(args[4], args[5])}`;
                return 'Z';
            });
            const { minY, maxY } = glyph.bbox;
            // The outline's own box, since a variable font's stored box is its default weight's.
            const { maxX } = glyph.path.bbox;
            drawn = {
                key,
                d: parts.join(''),
                top: -maxY * unit,
                bottom: -minY * unit,
                right: maxX * unit,
            };
            glyphs.set(key, drawn);
        }
        if (drawn.d !== '')
            placed.push({
                glyph: drawn,
                x: pen + (position?.xOffset ?? 0) * unit,
                y: -(position?.yOffset ?? 0) * unit,
            });
        pen += (position?.xAdvance ?? 0) * unit + tracking;
    });
    const width = ((pen - (run.glyphs.length > 0 ? tracking : 0)) * setting.size) / em;
    return { placed, width };
};

/**
 * How far a face reaches above and below its baseline at a size of 1, its ascent and descent, from
 * which CSS centers a line of it in its line box.
 */
export const lineMetricsOf = (
    face: Face,
    weight: number
): { readonly ascent: number; readonly descent: number } => {
    const font = fontAt(face, weight);
    return { ascent: font.ascent / font.unitsPerEm, descent: -font.descent / font.unitsPerEm };
};

/** Where a run of text starts and ends across the drawing, its anchor at x. */
export const extentOf = (
    text: string,
    x: number,
    setting: Setting
): { readonly left: number; readonly right: number } => {
    const { width } = shape(text, setting);
    const anchor = setting.anchor ?? 'start';
    const left = anchor === 'start' ? x : anchor === 'middle' ? x - width / 2 : x - width;
    return { left, right: left + width };
};

/** How far a run of text reaches above and below, its baseline at y, for a check that it fits. */
export const reachOf = (
    text: string,
    y: number,
    setting: Setting
): { readonly top: number; readonly bottom: number } => {
    const { placed } = shape(text, setting);
    const scale = setting.size / em;
    return {
        top: y + Math.min(0, ...placed.map(({ glyph, y: rise }) => glyph.top + rise)) * scale,
        bottom: y + Math.max(0, ...placed.map(({ glyph, y: rise }) => glyph.bottom + rise)) * scale,
    };
};

/**
 * Where the ink of a run of text ends across the drawing, its anchor at x: the right edge of its
 * last glyph's outline, rather than its advance, so a mark set after it sits the same distance
 * from any last letter.
 */
export const inkEndOf = (text: string, x: number, setting: Setting): number => {
    const { placed } = shape(text, setting);
    const { left } = extentOf(text, x, setting);
    const last = placed.at(-1);
    return last === undefined ? left : left + ((last.x + last.glyph.right) * setting.size) / em;
};
