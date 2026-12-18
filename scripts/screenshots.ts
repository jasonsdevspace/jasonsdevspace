/**
 * Takes the README's screenshot of each live project site, in its light and its dark theme, and
 * writes them to assets as WebP for the project cards to draw. It runs by hand when a site changes
 * the way it looks, never in CI, since a capture there would bring a browser into every run and
 * change the pictures each time.
 *
 *   npx playwright install chromium
 *   npm run screenshots
 *   npm run screenshots -- inventory-reservations
 *
 * Named sites are retaken alone, and with no name every site is.
 *
 * Each site follows the system's color scheme when the visitor has saved no theme, so the browser
 * reports light or dark and each picture starts with nothing saved. The browser sends Global
 * Privacy Control, which turns each site's visit counts off, and declines the ShelfLens tour, so
 * neither shows in a picture. Every picture waits for the page's fonts and images. The card around
 * each picture draws its outline, so the picture itself takes none.
 */
import { writeFileSync } from 'node:fs';

import { type Browser, chromium } from 'playwright';

/** A button a site's picture presses first, by its name, once or until it can be pressed no more. */
interface Press {
    readonly button: string;
    readonly untilDisabled?: boolean;
}

/** A live site and how its picture is taken. */
interface Site {
    /** The name its pictures take. */
    readonly name: string;
    readonly url: string;
    /** Anything optional the site offers, declined ahead in its storage. */
    readonly storage: Readonly<Record<string, string>>;
    /** What shows once the page is ready. */
    readonly ready: string;
    /** The buttons pressed, in order, to bring the page to what the picture shows. */
    readonly presses?: readonly Press[];
    /**
     * The heading of the panel the picture is cropped to, when it shows one panel rather than the
     * window: the panel's full width, from its top, in the shape the picture is saved in.
     */
    readonly panel?: string;
}

/**
 * The sites. The ShelfLens store builds itself in its worker on a first visit, so its picture waits
 * for the first product. The inventory-reservations demo plays its race under a row lock to the
 * end, buyer A's order placed and buyer B refused.
 */
const SITES: readonly Site[] = [
    {
        name: 'shelflens',
        url: 'https://jasonsdevspace.com/shelflens/',
        storage: { 'shelflens.tour': 'seen' },
        ready: 'a[data-sku]',
    },
    { name: 'design-kit', url: 'https://design-kit.dev/', storage: {}, ready: 'main' },
    { name: 'gametabletally', url: 'https://gametabletally.com/', storage: {}, ready: 'main' },
    {
        name: 'inventory-reservations',
        url: 'https://jasonsdevspace.com/inventory-reservations/',
        storage: {},
        ready: 'main',
        presses: [{ button: 'Row lock' }, { button: 'Next step', untilDisabled: true }],
        panel: 'Two buyers, one unit',
    },
];

/**
 * A small laptop's window, whose layout reads at the size a card draws it, taken at one and a half
 * times its pixels so the picture keeps detail when it is scaled down to be saved.
 */
const VIEWPORT = { width: 960, height: 600 };
const SCALE = 1.5;

const SCHEMES = ['light', 'dark'] as const;

/**
 * The size each picture is saved at, twice the 336 by 210 a project card draws it at, so it stays
 * sharp on a high density screen. It keeps the window's shape, 8 by 5.
 */
const SAVED = { width: 672, height: 420 };

/** The most times one button is pressed until it can be pressed no more. */
const MOST_PRESSES = 20;

/** The WebP quality, high enough that text keeps its edges. */
const QUALITY = 0.9;

/** How long any one wait may take, the ShelfLens store's first build included. */
const TIMEOUT = 60_000;

/** How long one image may take to decode before the picture is taken without it. */
const DECODE_TIMEOUT = 5_000;

const capture = async (
    browser: Browser,
    site: Site,
    scheme: (typeof SCHEMES)[number]
): Promise<Buffer> => {
    const context = await browser.newContext({
        viewport: VIEWPORT,
        deviceScaleFactor: SCALE,
        colorScheme: scheme,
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
    for (const { button, untilDisabled = false } of site.presses ?? []) {
        const control = page.getByRole('button', { name: button, exact: true });
        let pressed = 0;
        do {
            await control.click();
            pressed += 1;
        } while (untilDisabled && pressed < MOST_PRESSES && (await control.isEnabled()));
        if (untilDisabled && (await control.isEnabled()))
            throw new Error(`${button} could still be pressed after ${MOST_PRESSES} presses`);
    }
    const clip =
        site.panel === undefined
            ? undefined
            : await page
                  .getByRole('heading', { name: site.panel, exact: true })
                  .evaluate((heading, shape) => {
                      const box = (heading.parentElement ?? heading).getBoundingClientRect();
                      return {
                          x: box.left + scrollX,
                          y: box.top + scrollY,
                          width: box.width,
                          height: box.width * shape,
                      };
                  }, SAVED.height / SAVED.width);
    const shot = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
        ...(clip === undefined ? {} : { clip, fullPage: true }),
    });
    await context.close();
    return shot;
};

/** Scales the picture to the size it is saved at and encodes it as WebP, in the browser. */
const shrunk = async (browser: Browser, shot: Buffer): Promise<Buffer> => {
    const page = await browser.newPage();
    const webp = await page.evaluate(
        async ({ png, size, quality }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = size.width;
            canvas.height = size.height;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('no 2d canvas');
            context.imageSmoothingQuality = 'high';
            context.drawImage(image, 0, 0, size.width, size.height);
            const [type, data] = canvas.toDataURL('image/webp', quality).split(',');
            // A browser that cannot encode WebP hands back a PNG instead, which would pass unseen.
            if (type !== 'data:image/webp;base64' || !data) throw new Error('no WebP encoder');
            return data;
        },
        { png: shot.toString('base64'), size: SAVED, quality: QUALITY }
    );
    await page.close();
    return Buffer.from(webp, 'base64');
};

/** The sites named on the command line, or every site when none is named. */
const named = process.argv.slice(2);
const unknown = named.filter((name) => !SITES.some((site) => site.name === name));
if (unknown.length > 0) throw new Error(`no site named ${unknown.join(', ')}`);
const chosen = named.length === 0 ? SITES : SITES.filter((site) => named.includes(site.name));

const browser = await chromium.launch();
try {
    for (const site of chosen) {
        for (const scheme of SCHEMES) {
            const path = `assets/${site.name}-${scheme}.webp`;
            writeFileSync(
                new URL(`../${path}`, import.meta.url),
                await shrunk(browser, await capture(browser, site, scheme))
            );
            console.log(`Wrote ${path}`);
        }
    }
} finally {
    await browser.close();
}
