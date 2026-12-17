import { writeFileSync } from 'node:fs';

import { drawImages } from './images.ts';

/*
 * Draws every image into assets from the kit's tokens and the counted decisions.
 *
 * Usage: npm run draw
 */

for (const image of drawImages()) {
    writeFileSync(new URL(`../${image.file}`, import.meta.url), image.svg);
    console.log(`${image.file} ${(image.svg.length / 1024).toFixed(1)} KiB`);
}
