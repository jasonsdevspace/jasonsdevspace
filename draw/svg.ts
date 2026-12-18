import { at, em, extentOf, reachOf, type Setting, shape } from './fonts.ts';

/*
 * What every drawing shares: the frame of an SVG, text set as outlined paths, and a record of each
 * label drawn, its size, color and layout, so the tests can hold every label to a size and a
 * contrast without reading the paths back.
 */

/** Which layout a label belongs to: the wide one, the phone one, or the only one an image has. */
export type Layout = 'wide' | 'phone' | 'only';

/** A label as drawn, for the tests. */
export interface Label {
    readonly text: string;
    readonly size: number;
    readonly color: string;
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
    readonly layout: Layout;
    /**
     * What the label does: carry meaning, which a phone must show at a reading size, or mark an
     * end or a step, which may sit smaller.
     */
    readonly kind: Kind;
}

/** What a label does, which sets the smallest size a phone may draw it at. */
export type Kind = 'meaning' | 'marker';

/** A drawn image, its SVG and the labels in it. */
export interface Drawn {
    readonly svg: string;
    /** The image's title, which its alt text in the README repeats. */
    readonly title: string;
    readonly width: number;
    readonly height: number;
    readonly labels: readonly Label[];
    /** The widest an image draws its phone layout at, when it has one. */
    readonly phoneAt?: number;
}

/** The widest an image draws its phone layout at, as the media query inside each SVG reads. */
export const phoneWidth = 520;

/** Escapes text for an SVG title. */
export const escape = (text: string): string =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The rules every image's style begins with: the phone switch, and stillness for reduced motion. */
export const baseStyle = [
    `.N{display:none}@media (max-width:${phoneWidth}px){.W{display:none}.N{display:inline}}`,
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
];

/** An SVG with its title, its style and its body, on a transparent background. */
export const frame = (
    { width, height }: { readonly width: number; readonly height: number },
    title: string,
    style: readonly string[],
    body: readonly string[]
): string =>
    [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">`,
        `<title>${escape(title)}</title>`,
        '<style>',
        ...style,
        '</style>',
        ...body,
        '</svg>',
        '',
    ].join('\n');

/** How a label is drawn: its setting, its color, its layout and any attributes on its path. */
export interface TextOptions extends Setting {
    readonly color: string;
    readonly layout: Layout;
    /** A label marks an end or a step rather than carrying meaning. */
    readonly marker?: boolean;
    readonly attributes?: string;
}

/** A number inside a run of glyphs, to a hundredth of a size of 100. */
const fine = (value: number): string => String(Math.round(value * 100) / 100);

/**
 * The scale that sizes a run of glyphs, written to a millionth so the text is drawn at the size its
 * label records. Rounded to a hundredth, a size of 36.4 was drawn at 36.
 */
const exact = (value: number): string => String(Number(value.toFixed(6)));

/**
 * Draws runs of text from glyphs it defines once an image, and keeps a record of each label. A
 * run's attributes go on an outer group, so an animated transform never replaces the one that
 * places and sizes its glyphs.
 */
export class Writer {
    readonly labels: Label[] = [];
    readonly #ids = new Map<string, { readonly id: string; readonly d: string }>();

    /** A run of glyphs, its baseline at y and its anchor at x, not recorded as a label. */
    glyphs(
        text: string,
        { x, y }: { readonly x: number; readonly y: number },
        setting: Setting,
        { fill, attributes = '' }: { readonly fill: string; readonly attributes?: string }
    ): string {
        const { placed } = shape(text, setting);
        const { left } = extentOf(text, x, setting);
        const uses = placed
            .map(({ glyph, x: offset, y: rise }) => {
                let known = this.#ids.get(glyph.key);
                if (!known) {
                    known = { id: `g${this.#ids.size.toString(36)}`, d: glyph.d };
                    this.#ids.set(glyph.key, known);
                }
                return `<use href="#${known.id}" x="${fine(offset)}"${rise === 0 ? '' : ` y="${fine(rise)}"`}/>`;
            })
            .join('');
        const place = `transform="translate(${at(left)} ${at(y)}) scale(${exact(setting.size / em)})"`;
        return attributes === ''
            ? `<g fill="${fill}" ${place}>${uses}</g>`
            : `<g ${attributes} fill="${fill}"><g ${place}>${uses}</g></g>`;
    }

    /** One label, drawn as glyphs and recorded for the tests. */
    text(text: string, x: number, y: number, options: TextOptions): string {
        const { left, right } = extentOf(text, x, options);
        this.labels.push({
            text,
            size: options.size,
            color: options.color,
            left,
            right,
            ...reachOf(text, y, options),
            layout: options.layout,
            kind: options.marker === true ? 'marker' : 'meaning',
        });
        return this.glyphs(text, { x, y }, options, {
            fill: options.color,
            attributes: options.attributes ?? '',
        });
    }

    /** The glyphs this image uses, each defined once. */
    defs(): string {
        return `<defs>${[...this.#ids.values()].map(({ id, d }) => `<path id="${id}" d="${d}"/>`).join('')}</defs>`;
    }
}

/** A number written for an attribute, to a tenth. */
export const n = at;
