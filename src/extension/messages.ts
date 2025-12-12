import type { MapsScrapeRecord } from './types';

export type MapsScrapeStartMessage = {
  type: 'MAPS_SCRAPE_START';
  jobId?: string;
};

export type MapsScrapePauseMessage = {
  type: 'MAPS_SCRAPE_PAUSE';
  jobId?: string;
};

export type MapsScrapeResumeMessage = {
  type: 'MAPS_SCRAPE_RESUME';
  jobId?: string;
};

export type MapsScrapeStopMessage = {
  type: 'MAPS_SCRAPE_STOP';
  jobId?: string;
};

export type MapsScrapeBatchMessage = {
  type: 'MAPS_SCRAPE_BATCH';
  jobId: string;
  records: MapsScrapeRecord[];
};

export type MapsScrapeDoneMessage = {
  type: 'MAPS_SCRAPE_DONE';
  jobId: string;
  totalSent: number;
};

export type MapsScrapeProgressMessage = {
  type: 'MAPS_SCRAPE_PROGRESS';
  jobId: string;
  startMs: number;
  elapsedMs: number;
  totalCollected: number;
  speedRecordsPerMin: number;
  paused: boolean;
};

export type MapsScrapeErrorMessage = {
  type: 'MAPS_SCRAPE_ERROR';
  jobId: string;
  message: string;
};

export type PopupToBackgroundMessage =
  | MapsScrapeStartMessage
  | MapsScrapePauseMessage
  | MapsScrapeResumeMessage
  | MapsScrapeStopMessage;

export type ContentToBackgroundMessage =
  | MapsScrapeBatchMessage
  | MapsScrapeDoneMessage
  | MapsScrapeErrorMessage;

export type BackgroundToContentMessage =
  | MapsScrapeStartMessage
  | MapsScrapePauseMessage
  | MapsScrapeResumeMessage
  | MapsScrapeStopMessage;

export type BackgroundToPopupMessage = MapsScrapeProgressMessage | MapsScrapeErrorMessage;
