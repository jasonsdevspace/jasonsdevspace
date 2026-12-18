import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

/*
 * The checks the README's tests run, each over a README's text, so a test can hold the real README
 * to them and prove each one fails on a broken copy. Each returns its problems, one line each, and
 * an empty list when the text keeps its rule.
 */

/** An element's attributes by name, from the text of its opening tag. */
const attributesOf = (tag: string): Map<string, string> =>
    new Map(
        [...tag.matchAll(/\s([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map(
            (match) => [match[1]?.toLowerCase() ?? '', match[2] ?? match[3] ?? match[4] ?? '']
        )
    );

/** Every opening tag of an element in an HTML fragment, a quoted `>` read as part of its value. */
const tagsOf = (html: string, name: string): string[] =>
    [...html.matchAll(new RegExp(`<${name}\\b(?:[^>"']|"[^"]*"|'[^']*')*>`, 'gi'))].map(
        (match) => match[0]
    );

/**
 * The text GitHub draws, without the code a reader sees as code: fenced blocks, inline code and
 * HTML comments, so an example of a tag is not taken for an image. Code spans and comments are
 * taken in one pass from the left, so whichever opens first wins, as in Markdown: a comment opener
 * shown as code opens no comment, and a backtick inside a comment opens no code. A code span ends
 * at a run of backticks as long as the one that opened it, within its paragraph, so a stray
 * backtick hides nothing past a blank line.
 */
export const drawnText = (markdown: string): string =>
    markdown
        .replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1[`~]*[ \t]*$|(?![\s\S]))/gm, '')
        .replace(/<!--[\s\S]*?-->|(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])*?(?<!`)\1(?!`)/g, '');

/** A Markdown image, `![alt](source "title")`, as its alt text and its source. */
interface MarkdownImage {
    readonly alt: string;
    readonly source: string;
}

/**
 * Every reference-style image, `![alt][ref]`, `![][ref]` or `![alt]`, which the checks do not
 * resolve. The README writes its images inline and in pictures, so one written by reference fails
 * here rather than passing every other check unread.
 */
export const referenceImages = (markdown: string): string[] =>
    [...drawnText(markdown).matchAll(/!\[[^\]]*\](?:\[[^\]]*\])?(?!\()/g)].map(
        (match) =>
            `a reference-style image, which the checks cannot read, so write it inline: ${match[0]}`
    );

/** Every Markdown image in the text. */
const markdownImagesOf = (text: string): MarkdownImage[] =>
    [...text.matchAll(/!\[([^\]]*)\]\(\s*<?([^\s)>]*)>?[^)]*\)/g)].map((match) => ({
        alt: match[1] ?? '',
        source: match[2] ?? '',
    }));

/** The addresses a `srcset` names, without the width or density after each. */
const srcsetSources = (srcset: string): string[] =>
    srcset
        .split(',')
        .map((candidate) => candidate.trim().split(/\s+/)[0] ?? '')
        .filter((source) => source !== '');

/** Every address an image is drawn from: an `<img>`'s source, a `<source>`'s set, a Markdown image. */
const imageSources = (text: string): string[] => [
    ...tagsOf(text, 'img').map((tag) => attributesOf(tag).get('src') ?? ''),
    ...tagsOf(text, 'source').flatMap((tag) =>
        srcsetSources(attributesOf(tag).get('srcset') ?? '')
    ),
    ...markdownImagesOf(text).map((image) => image.source),
];

/** Whether an address leaves the repository: one with a scheme, such as `https:`, or `//`. */
const isOutside = (address: string): boolean =>
    /^[a-z][a-z\d+.-]*:/i.test(address) || address.startsWith('//');

/** The `<picture>` elements in the text, each as its inner HTML. */
export const picturesOf = (markdown: string): string[] =>
    [...drawnText(markdown).matchAll(/<picture\b[^>]*>([\s\S]*?)<\/picture\s*>/gi)].map(
        (match) => match[1] ?? ''
    );

/** Every image, HTML or Markdown, whose alt text is missing or blank. */
export const imagesWithoutAlt = (markdown: string): string[] => {
    const text = drawnText(markdown);
    return [
        ...tagsOf(text, 'img')
            .filter((tag) => (attributesOf(tag).get('alt') ?? '').trim() === '')
            .map((tag) => `no alt text: ${tag}`),
        ...markdownImagesOf(text)
            .filter((image) => image.alt.trim() === '')
            .map((image) => `no alt text: ![](${image.source})`),
    ];
};

/** Whether a `<source>` is the one a dark theme draws. */
const isDarkSource = (tag: string): boolean => {
    const attributes = attributesOf(tag);
    return (
        /\(\s*prefers-color-scheme\s*:\s*dark\s*\)/i.test(attributes.get('media') ?? '') &&
        srcsetSources(attributes.get('srcset') ?? '').length > 0
    );
};

/**
 * Every picture without both of its themes: a `<source>` for the dark one, and an `<img>` after it
 * that draws the light one, which a browser shows when no source matches.
 */
export const picturesWithoutThemes = (markdown: string): string[] =>
    picturesOf(markdown).flatMap((picture) => {
        const dark = tagsOf(picture, 'source').filter(isDarkSource);
        const darkSources = dark.flatMap((tag) =>
            srcsetSources(attributesOf(tag).get('srcset') ?? '')
        );
        const fallback = tagsOf(picture, 'img').map((tag) => attributesOf(tag).get('src') ?? '');
        const shown = picture.replace(/\s+/g, ' ').trim();
        if (dark.length === 0) return [`no dark source: ${shown}`];
        if (fallback.length === 0 || fallback.every((source) => source === ''))
            return [`no light fallback: ${shown}`];
        if (fallback.some((source) => darkSources.includes(source)))
            return [`the fallback is the dark image: ${shown}`];
        return [];
    });

/** Every image drawn from outside the repository. */
export const imagesFromOutside = (markdown: string): string[] =>
    imageSources(drawnText(markdown))
        .filter(isOutside)
        .map((source) => `from outside the repository: ${source}`);

/**
 * Every address in the repository the text names, as an image or a link, without its query or
 * fragment. A path that starts with `/` is read from the repository's root, as GitHub reads it.
 */
export const localFilesNamed = (markdown: string): string[] => {
    const text = drawnText(markdown);
    const links = [
        // A link's text may hold one image, as a linked image's does, `[![alt](image)](target)`.
        ...[
            ...text.matchAll(
                /(?<!!)\[(?:[^[\]]|!\[[^\]]*\]\([^)]*\))*\]\(\s*<?([^\s)>]*)>?[^)]*\)/g
            ),
        ].map((match) => match[1] ?? ''),
        ...tagsOf(text, 'a').map((tag) => attributesOf(tag).get('href') ?? ''),
    ];
    return [...imageSources(text), ...links]
        .filter((address) => address !== '' && !address.startsWith('#') && !isOutside(address))
        .map((address) => decodeURI(address.replace(/[?#].*$/, '').replace(/^\//, '')));
};

/** Every file the text names that the folder given does not hold. */
export const missingFiles = (markdown: string, root: string): string[] =>
    localFilesNamed(markdown)
        .filter((path) => !existsSync(resolve(root, path)))
        .map((path) => `no such file: ${path}`);

/**
 * The most bytes one screenshot may take. Each is a lossy WebP of a site at twice the width the
 * README draws it, and the largest comes in well under this, so a site that grows a little still
 * fits while a picture saved at the wrong size or in a heavier format fails.
 */
export const SCREENSHOT_BUDGET = 150 * 1024;

/** The formats a screenshot can take. Drawings are SVG text a script writes, held by their own tests. */
const isRaster = (path: string): boolean => /\.(?:avif|gif|jpe?g|png|webp)$/i.test(path);

/**
 * Every raster image the text draws from the repository whose file is larger than the budget. A
 * file the repository lacks is left to the file check, and an image from outside to its own check.
 */
export const imagesOverBudget = (markdown: string, root: string, budget: number): string[] =>
    imageSources(drawnText(markdown))
        .filter((source) => source !== '' && !isOutside(source))
        .map((source) => decodeURI(source.replace(/[?#].*$/, '').replace(/^\//, '')))
        .filter((path) => isRaster(path) && existsSync(resolve(root, path)))
        .flatMap((path) => {
            const bytes = statSync(resolve(root, path)).size;
            return bytes > budget
                ? [`over the budget of ${budget} bytes: ${path} is ${bytes} bytes`]
                : [];
        });

/** The inner HTML of each element of one name in an HTML fragment. */
const innerOf = (html: string, name: string): string[] =>
    [...html.matchAll(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}\\s*>`, 'gi'))].map(
        (match) => match[1] ?? ''
    );

/** An HTML fragment without the elements of one name. */
const without = (html: string, name: string): string =>
    html.replace(new RegExp(`<${name}\\b[^>]*>[\\s\\S]*?</${name}\\s*>`, 'gi'), '');

/**
 * Every HTML table row GitHub shades. Its style shades each even row of a table's head or body,
 * `tr:nth-child(2n)`, so a card grid keeps one row in its head and one in each body. Rows outside
 * a `<thead>` or `<tbody>` fall into the body a browser makes for them.
 */
export const shadedRows = (markdown: string): string[] =>
    innerOf(drawnText(markdown), 'table').flatMap((table) => {
        const rest = without(table, 'thead');
        const sections = [
            ...innerOf(table, 'thead'),
            ...innerOf(rest, 'tbody'),
            without(rest, 'tbody'),
        ];
        return sections.flatMap((section) =>
            tagsOf(section, 'tr')
                .filter((_, index) => index % 2 === 1)
                .map(
                    () =>
                        'a table row GitHub shades, an even row of its head or body, so give it its own <tbody>'
                )
        );
    });

/** A picture inside a link: where the link goes, the dark and light images and the alt text. */
export interface LinkedPicture {
    readonly href: string;
    readonly dark: string;
    readonly light: string;
    readonly alt: string;
    readonly width: string;
}

/** Every picture that is the whole of a link, in the order the text draws them. */
export const linkedPicturesOf = (markdown: string): LinkedPicture[] =>
    [
        ...drawnText(markdown).matchAll(
            /(<a\b(?:[^>"']|"[^"]*"|'[^']*')*>)\s*<picture\b[^>]*>([\s\S]*?)<\/picture\s*>\s*<\/a\s*>/gi
        ),
    ].map((match) => {
        const inner = match[2] ?? '';
        const dark = tagsOf(inner, 'source').find(isDarkSource);
        const image = attributesOf(tagsOf(inner, 'img')[0] ?? '');
        return {
            href: attributesOf(match[1] ?? '').get('href') ?? '',
            dark: srcsetSources(attributesOf(dark ?? '').get('srcset') ?? '')[0] ?? '',
            light: image.get('src') ?? '',
            alt: image.get('alt') ?? '',
            width: image.get('width') ?? '',
        };
    });
