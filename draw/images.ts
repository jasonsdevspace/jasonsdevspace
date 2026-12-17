import { type Decisions, readDecisions, totalOf } from './decisions.ts';
import { drawHeader } from './header.ts';
import { drawRace } from './race.ts';
import { drawStats } from './stats.ts';
import type { Drawn } from './svg.ts';
import { drawTimeline } from './timeline.ts';
import { readKit, type Scheme, themeFrom } from './tokens.ts';

/*
 * Every image the README shows that this repository draws, in light and dark, by the file name
 * each is written to under assets. The kit's resolver file and the decision counts are passed in,
 * so a test can draw from a changed copy of either.
 */

/** A drawn image and where it goes. */
export interface Image extends Drawn {
    readonly file: string;
    readonly name: string;
    readonly scheme: Scheme;
}

/** The command that redraws every image, which a failing check names. */
export const drawCommand = 'npm run draw';

export const drawImages = (
    resolver: unknown = readKit(),
    decisions: Decisions = readDecisions()
): Image[] => {
    const theme = themeFrom(resolver);
    const total = totalOf(decisions);
    return (['light', 'dark'] as const).flatMap((scheme) => {
        const palette = theme[scheme];
        const drawn: [string, Drawn][] = [
            ['header', drawHeader(theme, palette)],
            ['stats', drawStats(theme, palette, total)],
            ['timeline', drawTimeline(theme, palette)],
            ['race', drawRace(theme, palette)],
        ];
        return drawn.map(([name, image]) => ({
            ...image,
            name,
            scheme,
            file: `assets/${name}-${scheme}.svg`,
        }));
    });
};
