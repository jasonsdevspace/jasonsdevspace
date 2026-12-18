import { drawCards, drawPills } from './cards.ts';
import { drawHeader } from './header.ts';
import { drawProjects } from './projects.ts';
import { drawStats } from './stats.ts';
import type { Drawn } from './svg.ts';
import { drawTimeline } from './timeline.ts';
import { readKit, type Scheme, themeFrom } from './tokens.ts';

/*
 * Every image the README shows that this repository draws, in light and dark, by the file name
 * each is written to under assets. The kit's resolver file is passed in, so a test can draw from a
 * changed copy of it.
 */

/** A drawn image and where it goes. */
export interface Image extends Drawn {
    readonly file: string;
    readonly name: string;
    readonly scheme: Scheme;
}

/** The command that redraws every image, which a failing check names. */
export const drawCommand = 'npm run draw';

export const drawImages = (resolver: unknown = readKit()): Image[] => {
    const theme = themeFrom(resolver);
    return (['light', 'dark'] as const).flatMap((scheme) => {
        const palette = theme[scheme];
        const drawn: [string, Drawn][] = [
            ['header', drawHeader(theme, palette)],
            ['stats', drawStats(theme, palette)],
            ['timeline', drawTimeline(theme, palette)],
            ...drawCards(theme, palette),
            ...drawPills(theme, palette),
            ...drawProjects(theme, palette, scheme),
        ];
        return drawn.map(([name, image]) => ({
            ...image,
            name,
            scheme,
            file: `assets/${name}-${scheme}.svg`,
        }));
    });
};
