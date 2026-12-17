/*
 * Colors as the drawings need them: a CSS `oklch()` or hex color turned into the sRGB hex an SVG
 * writes, and the WCAG contrast between two colors. An oklch color outside sRGB is brought inside
 * by the gamut mapping CSS Color 4 gives browsers, so a drawn color matches the one the site shows.
 */

/** A color's red, green and blue, each from 0 to 1, in gamma-encoded sRGB. */
type Rgb = readonly [number, number, number];

/** A color in OKLab, its lightness and its two opposing axes. */
type Lab = readonly [number, number, number];

const toLinear = (channel: number): number =>
    Math.abs(channel) <= 0.04045
        ? channel / 12.92
        : Math.sign(channel) * ((Math.abs(channel) + 0.055) / 1.055) ** 2.4;

const toGamma = (channel: number): number =>
    Math.abs(channel) <= 0.0031308
        ? channel * 12.92
        : Math.sign(channel) * (1.055 * Math.abs(channel) ** (1 / 2.4) - 0.055);

/** OKLab to gamma-encoded sRGB, unclamped, by the matrices of the OKLab definition. */
const labToRgb = ([l, a, b]: Lab): Rgb => {
    const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        toGamma(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
        toGamma(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
        toGamma(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
    ];
};

/** Gamma-encoded sRGB to OKLab. */
const rgbToLab = (rgb: Rgb): Lab => {
    const [red, green, blue] = rgb.map(toLinear) as unknown as Rgb;
    const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
    return [
        0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
        1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
        0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
    ];
};

const inGamut = (rgb: Rgb): boolean =>
    rgb.every((channel) => channel >= -1e-6 && channel <= 1 + 1e-6);

const clip = (rgb: Rgb): Rgb =>
    rgb.map((channel) => Math.min(1, Math.max(0, channel))) as unknown as Rgb;

const distance = (first: Lab, second: Lab): number =>
    Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);

/** An oklch color's lab form, from its lightness, chroma and hue in degrees. */
const oklchToLab = (lightness: number, chroma: number, hue: number): Lab => [
    lightness,
    chroma * Math.cos((hue * Math.PI) / 180),
    chroma * Math.sin((hue * Math.PI) / 180),
];

/**
 * An oklch color in sRGB, by the binary search on chroma that CSS Color 4 sets out for mapping a
 * color into a display's gamut, with its just noticeable difference of 0.02.
 */
const mapOklch = (lightness: number, chroma: number, hue: number): Rgb => {
    if (lightness >= 1) return [1, 1, 1];
    if (lightness <= 0) return [0, 0, 0];
    const origin = labToRgb(oklchToLab(lightness, chroma, hue));
    if (inGamut(origin)) return origin;
    const noticeable = 0.02;
    const epsilon = 0.0001;
    let clipped = clip(origin);
    if (distance(rgbToLab(clipped), oklchToLab(lightness, chroma, hue)) < noticeable)
        return clipped;
    let low = 0;
    let high = chroma;
    let lowInGamut = true;
    while (high - low > epsilon) {
        const middle = (low + high) / 2;
        const current = labToRgb(oklchToLab(lightness, middle, hue));
        if (lowInGamut && inGamut(current)) {
            low = middle;
            continue;
        }
        clipped = clip(current);
        const error = distance(rgbToLab(clipped), oklchToLab(lightness, middle, hue));
        if (error < noticeable) {
            if (noticeable - error < epsilon) return clipped;
            lowInGamut = false;
            low = middle;
        } else {
            high = middle;
        }
    }
    return clipped;
};

const hexOf = (rgb: Rgb): string =>
    `#${clip(rgb)
        .map((channel) =>
            Math.round(channel * 255)
                .toString(16)
                .padStart(2, '0')
        )
        .join('')}`;

/** A number from a CSS value, a percentage read as a fraction. */
const numberOf = (value: string): number =>
    value.endsWith('%') ? Number.parseFloat(value) / 100 : Number.parseFloat(value);

/** A CSS color, a six-digit hex or an opaque `oklch()`, as the lowercase six-digit hex SVG writes. */
export const toHex = (color: string): string => {
    const value = color.trim().toLowerCase();
    if (/^#[\da-f]{6}$/.test(value)) return value;
    const oklch = /^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value);
    if (oklch?.[1] === undefined || oklch[2] === undefined || oklch[3] === undefined)
        throw new Error(`not a color the drawings read: ${color}`);
    return hexOf(mapOklch(numberOf(oklch[1]), Number(oklch[2]), Number(oklch[3])));
};

/** A hex color's channels from 0 to 1. */
const channelsOf = (hex: string): Rgb => {
    const value = toHex(hex);
    return [1, 3, 5].map(
        (start) => Number.parseInt(value.slice(start, start + 2), 16) / 255
    ) as unknown as Rgb;
};

/** A color laid over a ground at an opacity, as the hex a reader sees. */
export const over = (color: string, ground: string, opacity: number): string => {
    const top = channelsOf(color);
    const bottom = channelsOf(ground);
    return hexOf(
        top.map(
            (channel, index) => channel * opacity + (bottom[index] ?? 0) * (1 - opacity)
        ) as unknown as Rgb
    );
};

const luminance = (hex: string): number => {
    const [red, green, blue] = channelsOf(hex).map(toLinear) as unknown as Rgb;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The WCAG contrast ratio between two colors, from 1 to 21. */
export const contrast = (first: string, second: string): number => {
    const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a) as [
        number,
        number,
    ];
    return (light + 0.05) / (dark + 0.05);
};
