import type { MapsScrapeRecord } from './types';

type ScrapeTarget = {
  href: string;
  name?: string;
  element?: HTMLAnchorElement;
};

export type GoogleMapsScraperOptions = {
  batchSize?: number;
  scrollDelayMs?: number;
  scanIntervalMs?: number;
  maxNoNewScrolls?: number;
};

export type GoogleMapsScraperHandlers = {
  onBatch: (records: MapsScrapeRecord[]) => void | Promise<void>;
  onDone: (totalSent: number) => void | Promise<void>;
  onError?: (message: string) => void | Promise<void>;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const arabicIndicDigits: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9'
};

const normalizeDigits = (value: string) =>
  value.replace(/[٠-٩۰-۹]/g, (d) => arabicIndicDigits[d] ?? d);

const parseLocaleNumber = (raw: string): number | undefined => {
  const normalized = normalizeDigits(raw)
    .replace(/\s/g, '')
    .replace(/[()]/g, '')
    .replace(/[,٬]/g, '')
    .replace(/٫/g, '.')
    .match(/-?\d+(?:\.\d+)?/g)?.[0];

  if (!normalized) return undefined;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : undefined;
};

const parseCoordinatesFromUrl = (url: string): { lat?: number; lng?: number } => {
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }

  const bangMatch = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    return { lat: Number(bangMatch[1]), lng: Number(bangMatch[2]) };
  }

  return {};
};

const parseBusinessIdFromUrl = (url: string): string | undefined => {
  const cid = new URL(url, window.location.origin).searchParams.get('cid');
  if (cid) return cid;

  const hex = url.match(/0x[0-9a-fA-F]+:0x[0-9a-fA-F]+/);
  if (hex) return hex[0];

  return undefined;
};

const findResultsFeed = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[role="feed"]') ?? null;

const findResultAnchors = (feed: HTMLElement): HTMLAnchorElement[] => {
  const primary = Array.from(feed.querySelectorAll<HTMLAnchorElement>('a.hfpxzc[href]'));
  if (primary.length > 0) return primary;

  const fallback = Array.from(
    feed.querySelectorAll<HTMLAnchorElement>('a[href*="/maps/place/"]')
  ).filter((a) => !a.href.includes('/maps/dir/'));

  return fallback;
};

const yieldToMain = async () => {
  if (typeof window.requestIdleCallback === 'function') {
    await new Promise<void>((resolve) =>
      window.requestIdleCallback(() => resolve(), { timeout: 250 })
    );
    return;
  }

  await sleep(0);
};

const waitFor = async <T>(
  getValue: () => T | null | undefined,
  { timeoutMs = 7000, intervalMs = 50 }: { timeoutMs?: number; intervalMs?: number } = {}
): Promise<T | null> => {
  const start = Date.now();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const value = getValue();
    if (value != null) return value;

    if (Date.now() - start > timeoutMs) return null;
    await sleep(intervalMs);
  }
};

const textContent = (el: Element | null | undefined): string | undefined => {
  const text = el?.textContent?.trim();
  return text ? text : undefined;
};

const valueFromDataItem = (el: Element | null): string | undefined => {
  if (!el) return undefined;

  return (
    textContent(el.querySelector('.Io6YTe')) ??
    textContent(el.querySelector('.fontBodyMedium')) ??
    textContent(el)
  );
};

const getDetailsValueById = (dataItemId: string): string | undefined =>
  valueFromDataItem(document.querySelector(`[data-item-id="${dataItemId}"]`));

const getDetailsValueByPrefix = (dataItemIdPrefix: string): string | undefined =>
  valueFromDataItem(document.querySelector(`[data-item-id^="${dataItemIdPrefix}"]`));

const parseRatingAndReviews = (): { rating?: number; reviewCount?: number } => {
  const ratingText =
    textContent(document.querySelector('div.F7nice span.MW4etd')) ??
    textContent(document.querySelector('span.MW4etd'));

  const reviewsText =
    textContent(document.querySelector('div.F7nice span.UY7F9')) ??
    textContent(document.querySelector('span.UY7F9'));

  return {
    rating: ratingText ? parseLocaleNumber(ratingText) : undefined,
    reviewCount: reviewsText ? parseLocaleNumber(reviewsText) : undefined
  };
};

const extractExternalUrl = (href: string): string => {
  try {
    const url = new URL(href);

    if (url.hostname.endsWith('google.com') && url.pathname === '/url') {
      const external = url.searchParams.get('q') ?? url.searchParams.get('url');
      if (external) return external;
    }

    return href;
  } catch {
    return href;
  }
};

const parseWebsite = (): string | undefined => {
  const websiteAnchor =
    document.querySelector<HTMLAnchorElement>('a[data-item-id="authority"][href]') ??
    document.querySelector<HTMLAnchorElement>('[data-item-id="authority"] a[href]');

  const href = websiteAnchor?.href;
  if (!href) return undefined;

  return extractExternalUrl(href);
};

const parseEmail = (): string | undefined => {
  const mailto = document.querySelector<HTMLAnchorElement>('a[href^="mailto:"]');
  if (mailto?.href) return mailto.href.replace(/^mailto:/, '').split('?')[0];

  return undefined;
};

const parseName = (): string | undefined =>
  textContent(document.querySelector('h1.DUwDvf')) ?? textContent(document.querySelector('h1'));

const parseCategory = (): string | undefined =>
  textContent(document.querySelector('button.DkEaL')) ??
  textContent(document.querySelector('div.LBG65b')); // fallback

const parsePlusCode = (): string | undefined => getDetailsValueById('oloc');

const openTargetInPane = async (target: ScrapeTarget) => {
  const feed = findResultsFeed();

  let anchor = target.element;
  if (!anchor || !anchor.isConnected) {
    if (feed) {
      anchor = findResultAnchors(feed).find((a) => a.href === target.href);
    }
  }

  if (!anchor) {
    throw new Error('Could not find result anchor to open');
  }

  anchor.scrollIntoView({ block: 'center' });
  await sleep(50);
  anchor.click();
};

const goBackToResults = async () => {
  const backButton = document.querySelector<HTMLButtonElement>('button[jsaction="pane.back"]');
  if (backButton) {
    backButton.click();
  } else {
    window.history.back();
  }

  await waitFor(() => findResultsFeed(), { timeoutMs: 7000, intervalMs: 50 });
};

const scrapeActivePlaceDetails = (fallbackName?: string): MapsScrapeRecord | null => {
  const googleUrl = window.location.href;
  const name = parseName() ?? fallbackName;
  if (!name) return null;

  const { lat, lng } = parseCoordinatesFromUrl(googleUrl);

  const { rating, reviewCount } = parseRatingAndReviews();

  const record: MapsScrapeRecord = {
    source: 'google_maps',
    scrapedAt: new Date().toISOString(),

    name,
    businessId: parseBusinessIdFromUrl(googleUrl),
    googleUrl,

    website: parseWebsite(),
    email: parseEmail(),

    address: getDetailsValueById('address'),
    phone: getDetailsValueByPrefix('phone:tel') ?? getDetailsValueByPrefix('phone'),

    rating,
    reviewCount,

    lat,
    lng,

    category: parseCategory(),
    plusCode: parsePlusCode()
  };

  return record;
};

export class GoogleMapsScraper {
  private paused = false;
  private stopped = false;

  private seen = new Set<string>();
  private queue: ScrapeTarget[] = [];

  private totalSent = 0;

  private readonly options: Required<GoogleMapsScraperOptions>;

  constructor(private handlers: GoogleMapsScraperHandlers, options: GoogleMapsScraperOptions = {}) {
    this.options = {
      batchSize: options.batchSize ?? 10,
      scrollDelayMs: options.scrollDelayMs ?? 800,
      scanIntervalMs: options.scanIntervalMs ?? 250,
      maxNoNewScrolls: options.maxNoNewScrolls ?? 6
    };
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  stop() {
    this.stopped = true;
  }

  async start() {
    try {
      await this.run();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.handlers.onError?.(message);
    }
  }

  private async run() {
    const batch: MapsScrapeRecord[] = [];

    let noNewScrolls = 0;

    while (!this.stopped) {
      if (this.paused) {
        await sleep(200);
        continue;
      }

      const feed = findResultsFeed();
      if (!feed) {
        await sleep(500);
        continue;
      }

      const anchors = findResultAnchors(feed);
      let added = 0;

      for (const a of anchors) {
        const href = a.href;
        if (!href) continue;

        if (this.seen.has(href)) continue;
        this.seen.add(href);
        added += 1;

        this.queue.push({ href, name: a.getAttribute('aria-label') ?? undefined, element: a });
      }

      if (this.queue.length === 0) {
        if (added === 0) noNewScrolls += 1;

        feed.scrollTop = feed.scrollHeight;
        await sleep(this.options.scrollDelayMs);

        if (noNewScrolls >= this.options.maxNoNewScrolls) {
          break;
        }

        continue;
      }

      noNewScrolls = 0;

      const scrollTopBefore = feed.scrollTop;

      const target = this.queue.shift();
      if (!target) continue;

      await openTargetInPane(target);

      const gotName = await waitFor(() => parseName(), { timeoutMs: 7000 });
      if (!gotName) {
        await goBackToResults();
        await sleep(100);
        feed.scrollTop = scrollTopBefore;
        await sleep(200);
        continue;
      }

      const record = scrapeActivePlaceDetails(target.name);
      if (record) {
        batch.push(record);

        if (batch.length >= this.options.batchSize && !this.paused) {
          const sending = batch.splice(0, batch.length);
          await this.handlers.onBatch(sending);
          this.totalSent += sending.length;
        }
      }

      await goBackToResults();
      await sleep(100);

      const feedAfter = findResultsFeed();
      if (feedAfter) feedAfter.scrollTop = scrollTopBefore;

      await yieldToMain();
      await sleep(this.options.scanIntervalMs);
    }

    if (batch.length > 0) {
      const sending = batch.splice(0, batch.length);
      await this.handlers.onBatch(sending);
      this.totalSent += sending.length;
    }

    await this.handlers.onDone(this.totalSent);
  }
}
