import type { Face } from './fonts.ts';
import type { Role, Scheme } from './tokens.ts';

/*
 * The portfolio's theme: the brand the site lays over the design kit, so the profile's images
 * match the site they lead to. These are the values jasonsdevspace.github.io sets on the kit's
 * roles in src/styles/global.css, kept here word for word, and a change there is made here too.
 * Every role the site leaves to the kit is read from the kit's tokens. The site writes the kit's
 * own dark line color, #3a3a3a, so the dark line is read from the kit as well. Text is set in the
 * site's faces, Inter and JetBrains Mono, from the same font packages the site serves.
 */
export const portfolioOverrides: Readonly<
    Partial<Record<Role, Readonly<Partial<Record<Scheme, string>>>>>
> = {
    fg: { light: 'oklch(20% 0 0)', dark: 'oklch(96% 0 0)' },
    muted: { light: 'oklch(40% 0 0)', dark: 'oklch(70% 0 0)' },
    line: { light: 'oklch(88% 0 0)' },
    accent: { light: 'oklch(45% 0.17 145)', dark: 'oklch(82% 0.2 145)' },
    'on-accent': { light: 'oklch(99% 0 0)', dark: 'oklch(14% 0 0)' },
};

/**
 * The face the site sets the kit's chips in, as its `--dk-pill-font: var(--dk-font-mono)` names it.
 * Without it the kit's chip takes the face around it.
 */
export const portfolioPillFace: Face = 'mono';
