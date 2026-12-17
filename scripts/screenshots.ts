/**
 * Takes the README's screenshot of each live project site, in its light and its dark theme, and
 * writes them to assets as WebP. It runs by hand when a site changes the way it looks, never in CI,
 * since a capture there would bring a browser into every run and change the pictures each time.
 *
 *   npx playwright install chromium
 *   npm run screenshots
 *
 * Each site follows the system's color scheme when the visitor has saved no theme, so the browser
 * reports light or dark and each picture starts with nothing saved. The browser sends Global
 * Privacy Control, which turns each site's visit counts off, and declines the ShelfLens tour, so
 * neither shows in a picture. Every picture waits for the page's fonts and images, and takes a thin
 * edge in the theme's border color, so a white page keeps its outline on a white README.
 */
import { writeFileSync } from 'node:fs';

import { type Browser, chromium } from 'playwright';

/**
 * The sites, each with the name its pictures take, anything optional it offers that is declined
 * ahead, and what shows once it is ready. The ShelfLens store builds itself in its worker on a first
 * visit, so its picture waits for the first product.
 */
const SITES = [
    {
        name: 'shelflens',
        url: 'https://jasonsdevspace.com/shelflens/',
        storage: { 'shelflens.tour': 'seen' },
        ready: 'a[data-sku]',
    },
    { name: 'design-kit', url: 'https://design-kit.dev/', storage: {}, ready: 'main' },
    { name: 'gametabletally', url: 'https://gametabletally.com/', storage: {}, ready: 'main' },
] as const;

/**
 * A small laptop's window, whose layout reads at the README's width. The pictures are taken at
 * twice the width the README draws them, 720 pixels, so they stay sharp on a high density screen.
 */
const VIEWPORT = { width: 960, height: 600 };
const SCALE = 1.5;

/** GitHub's own border colors, so the edge matches the rest of the page in each theme. */
const THEMES = [
    { scheme: 'light', edge: '#d1d9e0' },
    { scheme: 'dark', edge: '#3d444d' },
] as const;

/** The edge's width in the picture's pixels, one pixel where the README draws it. */
const EDGE = 2;

/** The WebP quality, high enough that text keeps its edges. */
const QUALITY = 0.9;

/** How long any one wait may take, the ShelfLens store's first build included. */
const TIMEOUT = 60_000;

/** How long one image may take to decode before the picture is taken without it. */
const DECODE_TIMEOUT = 5_000;

const capture = async (
    browser: Browser,
    site: (typeof SITES)[number],
    theme: (typeof THEMES)[number]
): Promise<Buffer> => {
    const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: SCALE,
        colorScheme: theme.scheme,
        reducedMotion: 'reduce',
        locale: 'en-US',
        timezoneId: 'America/Chicago',
    });
    context.setDefaultTimeout(TIMEOUT);
    context.setDefaultNavigationTimeout(TIMEOUT);
    // The signal goes to the site's own origin alone, since an unexpected header on a request to
    // another origin can fail its preflight.
    const origin = new URL(site.url).origin;
    await context.route('**/*', (route) => {
        const request = route.request();
        return new URL(request.url()).origin === origin
            ? route.continue({ headers: { ...request.headers(), 'sec-gpc': '1' } })
            : route.continue();
    });
    await context.addInitScript((storage: Record<string, string>) => {
        Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true });
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
    }, site.storage);
    const page = await context.newPage();
    await page.goto(site.url, { waitUntil: 'load' });
    await page.locator(site.ready).first().waitFor();
    await page.waitForLoadState('networkidle');
    // Only the images in the window or already loaded, since a lazy one below the fold never
    // loads, and each with a limit, so one slow image cannot hold the run.
    await page.evaluate(async (limit) => {
        await document.fonts.ready;
        const shown = [...document.images].filter((image) => {
            const box = image.getBoundingClientRect();
            const inWindow =
                box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
            return image.complete || inWindow;
        });
        await Promise.all(
            shown.map((image) =>
                Promise.race([
                    image.decode().catch(() => undefined),
                    new Promise((resolve) => setTimeout(resolve, limit)),
                ])
            )
        );
    }, DECODE_TIMEOUT);
    const shot = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    await context.close();
    return shot;
};

/** Draws the edge on the picture and saves it as WebP, in the browser, which encodes it. */
const framed = async (browser: Browser, shot: Buffer, edge: string): Promise<Buffer> => {
    const page = await browser.newPage();
    const webp = await page.evaluate(
        async ({ png, edge, width, quality }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('no 2d canvas');
            context.drawImage(image, 0, 0);
            context.strokeStyle = edge;
            context.lineWidth = width;
            context.strokeRect(width / 2, width / 2, canvas.width - width, canvas.height - width);
            const [type, data] = canvas.toDataURL('image/webp', quality).split(',');
            // A browser that cannot encode WebP hands back a PNG instead, which would pass unseen.
            if (type !== 'data:image/webp;base64' || !data) throw new Error('no WebP encoder');
            return data;
        },
        { png: shot.toString('base64'), edge, width: EDGE, quality: QUALITY }
    );
    await page.close();
    return Buffer.from(webp, 'base64');
};

const browser = await chromium.launch();
try {
    for (const site of SITES) {
        for (const theme of THEMES) {
            const path = `assets/${site.name}-${theme.scheme}.webp`;
            writeFileSync(
                new URL(`../${path}`, import.meta.url),
                await framed(browser, await capture(browser, site, theme), theme.edge)
            );
            console.log(`Wrote ${path}`);
        }
    }
} finally {
    await browser.close();
}
