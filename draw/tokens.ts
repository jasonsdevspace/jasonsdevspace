import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { toHex } from './color.ts';
import type { Face } from './fonts.ts';
import { portfolioOverrides, portfolioPillFace } from './portfolio-theme.ts';

/*
 * The values every drawing is made from: the design kit's tokens, read from the pinned release's
 * resolver file, with the portfolio's brand laid over them where the site sets its own. Only that
 * brand is written out, in portfolio-theme.ts, so a new kit release redraws every image by itself.
 */

const require = createRequire(import.meta.url);

/** The color roles the drawings use. */
export const roles = ['fg', 'muted', 'accent', 'on-accent', 'line', 'control'] as const;
export type Role = (typeof roles)[number];

/** The two themes, as the kit names its contexts and GitHub names its pictures' sources. */
export type Scheme = 'light' | 'dark';

/** One theme's colors, each as a hex. */
export type Palette = Readonly<Record<Role, string>>;

/**
 * The kit's plain chip, `.dk-pill` on an element that is not a link, its sizes in pixels at a root
 * size of 16, read from the tokens its rule names.
 */
export interface Pill {
    /** The face the portfolio sets chips in. */
    readonly face: Face;
    /** --dk-text-caption, the chip's text size. */
    readonly textSize: number;
    /** --dk-leading-tight, the chip's line height over its text size. */
    readonly leading: number;
    /** --dk-space-3, the space beside the text. */
    readonly paddingInline: number;
    /** --dk-space-1, the space above and below the line. */
    readonly paddingBlock: number;
    /** --dk-space-2, the space between two chips in a row. */
    readonly gap: number;
    /** min(--dk-radius-pill, --dk-target / 2), the corner. */
    readonly radius: number;
    /** The rule's 1px border, written in the rule rather than a token. */
    readonly border: number;
}

/** What a drawing reads: a palette for each theme and the kit's weights, corners and chip. */
export interface Theme {
    readonly light: Palette;
    readonly dark: Palette;
    readonly weight: { readonly normal: number; readonly medium: number; readonly strong: number };
    /** The kit's small corner, in pixels at a root size of 16. */
    readonly radius: number;
    /** The kit's large corner, for a card, in pixels at a root size of 16. */
    readonly radiusLarge: number;
    readonly pill: Pill;
}

/** A token's group in the resolver: names to tokens, each with a type and a value. */
type Group = Readonly<Record<string, { readonly $value?: unknown } | undefined>>;

const tokenGroup = (value: unknown, where: string): Group => {
    const group = (value as { dk?: unknown } | undefined)?.dk;
    if (typeof group !== 'object' || group === null) throw new Error(`no dk tokens at ${where}`);
    return group as Group;
};

const valueOf = (group: Group, name: string): unknown => {
    const token = group[name];
    if (token?.$value === undefined) throw new Error(`design-kit has no token named ${name}`);
    return token.$value;
};

const numberOf = (group: Group, name: string): number => {
    const value = valueOf(group, name);
    if (typeof value === 'number') return value;
    const dimension = value as { value?: unknown; unit?: unknown };
    if (typeof dimension.value !== 'number') throw new Error(`${name} is not a number`);
    if (dimension.unit === 'rem') return dimension.value * 16;
    return dimension.value;
};

const colorOf = (group: Group, name: string): string => {
    const hex = (valueOf(group, name) as { hex?: unknown }).hex;
    if (typeof hex !== 'string') throw new Error(`${name} has no hex`);
    return toHex(hex);
};

/** The kit's resolver file, as the pinned release ships it. */
export const readKit = (): unknown =>
    JSON.parse(
        readFileSync(require.resolve('@jasonsdevspace/design-kit/tokens.resolver.json'), 'utf8')
    ) as unknown;

/** The theme a resolver file gives, with the portfolio's brand over the kit's colors. */
export const themeFrom = (resolver: unknown): Theme => {
    const file = resolver as {
        sets?: { base?: { sources?: unknown[] } };
        modifiers?: { theme?: { contexts?: Record<string, unknown[] | undefined> } };
    };
    const base = tokenGroup(file.sets?.base?.sources?.[0], 'sets.base');
    const paletteOf = (scheme: Scheme): Palette => {
        const group = tokenGroup(file.modifiers?.theme?.contexts?.[scheme]?.[0], scheme);
        return Object.fromEntries(
            roles.map((role) => {
                const brand = portfolioOverrides[role]?.[scheme];
                return [role, brand === undefined ? colorOf(group, role) : toHex(brand)];
            })
        ) as Palette;
    };
    return {
        light: paletteOf('light'),
        dark: paletteOf('dark'),
        weight: {
            normal: numberOf(base, 'weight-normal'),
            medium: numberOf(base, 'weight-medium'),
            strong: numberOf(base, 'weight-strong'),
        },
        radius: numberOf(base, 'radius-small'),
        radiusLarge: numberOf(base, 'radius-large'),
        pill: {
            face: portfolioPillFace,
            textSize: numberOf(base, 'text-caption'),
            leading: numberOf(base, 'leading-tight'),
            paddingInline: numberOf(base, 'space-3'),
            paddingBlock: numberOf(base, 'space-1'),
            gap: numberOf(base, 'space-2'),
            radius: Math.min(numberOf(base, 'radius-pill'), numberOf(base, 'target') / 2),
            border: 1,
        },
    };
};
