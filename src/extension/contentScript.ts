import type {
  BackgroundToContentMessage,
  ContentToBackgroundMessage,
  MapsScrapeBatchMessage,
  MapsScrapeDoneMessage,
  MapsScrapeErrorMessage
} from './messages';
import { GoogleMapsScraper } from './mapsScraper';
import type { MapsScrapeRecord } from './types';

let activeJobId: string | null = null;
let scraper: GoogleMapsScraper | null = null;

const sendToBackground = (message: ContentToBackgroundMessage) => {
  chrome.runtime.sendMessage(message);
};

const sendBatch = (jobId: string, records: MapsScrapeRecord[]) => {
  const msg: MapsScrapeBatchMessage = { type: 'MAPS_SCRAPE_BATCH', jobId, records };
  sendToBackground(msg);
};

const sendDone = (jobId: string, totalSent: number) => {
  const msg: MapsScrapeDoneMessage = { type: 'MAPS_SCRAPE_DONE', jobId, totalSent };
  sendToBackground(msg);
};

const sendError = (jobId: string, message: string) => {
  const msg: MapsScrapeErrorMessage = { type: 'MAPS_SCRAPE_ERROR', jobId, message };
  sendToBackground(msg);
};

const startScrape = (jobId: string) => {
  if (scraper) {
    scraper.stop();
    scraper = null;
  }

  activeJobId = jobId;
  scraper = new GoogleMapsScraper(
    {
      onBatch: async (records) => {
        if (!activeJobId) return;
        sendBatch(activeJobId, records);
      },
      onDone: async (totalSent) => {
        if (!activeJobId) return;
        sendDone(activeJobId, totalSent);
        activeJobId = null;
        scraper = null;
      },
      onError: async (message) => {
        if (!activeJobId) return;
        sendError(activeJobId, message);
      }
    },
    {
      batchSize: 10,
      scrollDelayMs: 800,
      scanIntervalMs: 250,
      maxNoNewScrolls: 6
    }
  );

  void scraper.start();
};

chrome.runtime.onMessage.addListener(
  (raw: BackgroundToContentMessage, _sender: unknown, sendResponse: (response?: unknown) => void) => {
    const message = raw as BackgroundToContentMessage;

    if (!message || typeof message !== 'object' || !('type' in message)) {
      sendResponse({ ok: false });
      return;
    }

    if (message.type === 'MAPS_SCRAPE_START') {
      if (!message.jobId) {
        sendResponse({ ok: false, error: 'missing_job_id' });
        return;
      }

      startScrape(message.jobId);
      sendResponse({ ok: true });
      return;
    }

    if (!activeJobId || !message.jobId || message.jobId !== activeJobId) {
      sendResponse({ ok: false, ignored: true });
      return;
    }

    if (message.type === 'MAPS_SCRAPE_PAUSE') {
      scraper?.pause();
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'MAPS_SCRAPE_RESUME') {
      scraper?.resume();
      sendResponse({ ok: true });
      return;
    }

    if (message.type === 'MAPS_SCRAPE_STOP') {
      scraper?.stop();
      sendResponse({ ok: true });
      return;
    }

    sendResponse({ ok: false });
  }
);
