import type {
  BackgroundToContentMessage,
  BackgroundToPopupMessage,
  ContentToBackgroundMessage,
  PopupToBackgroundMessage
} from './messages';
import type { MapsScrapeRecord } from './types';

type JobState = {
  jobId: string;
  startMs: number;
  totalCollected: number;
  paused: boolean;
  stopped: boolean;
  records: MapsScrapeRecord[];
};

let currentJob: JobState | null = null;

const computeProgressMessage = (job: JobState): BackgroundToPopupMessage => {
  const elapsedMs = Date.now() - job.startMs;
  const elapsedMin = elapsedMs / 60000;
  const speedRecordsPerMin = elapsedMin > 0 ? job.totalCollected / elapsedMin : 0;

  return {
    type: 'MAPS_SCRAPE_PROGRESS',
    jobId: job.jobId,
    startMs: job.startMs,
    elapsedMs,
    totalCollected: job.totalCollected,
    speedRecordsPerMin,
    paused: job.paused
  };
};

const sendProgressToPopup = () => {
  if (!currentJob) return;
  chrome.runtime.sendMessage(computeProgressMessage(currentJob));
};

const persistJobToStorage = async (job: JobState) =>
  new Promise<void>((resolve) => {
    if (!chrome.storage?.local?.set) {
      resolve();
      return;
    }

    const key = `mapsScrape:${job.jobId}`;
    chrome.storage.local.set({ [key]: job.records }, () => resolve());
  });

const createJobId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const queryActiveTabId = async (): Promise<number | null> =>
  new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs: Array<{ id?: number }>) => {
      const tabId = tabs?.[0]?.id;
      resolve(typeof tabId === 'number' ? tabId : null);
    });
  });

const sendToActiveTab = async (message: BackgroundToContentMessage) => {
  const tabId = await queryActiveTabId();
  if (tabId == null) throw new Error('No active tab found');

  chrome.tabs.sendMessage(tabId, message);
};

const isPopupMessage = (message: unknown): message is PopupToBackgroundMessage => {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    (message as { type: string }).type.startsWith('MAPS_SCRAPE_') &&
    !['MAPS_SCRAPE_BATCH', 'MAPS_SCRAPE_DONE', 'MAPS_SCRAPE_ERROR'].includes(
      (message as { type: string }).type
    )
  );
};

const isContentMessage = (message: unknown): message is ContentToBackgroundMessage => {
  return (
    typeof message === 'object' &&
    message !== null &&
    'type' in message &&
    ['MAPS_SCRAPE_BATCH', 'MAPS_SCRAPE_DONE', 'MAPS_SCRAPE_ERROR'].includes(
      (message as { type: string }).type
    )
  );
};

chrome.runtime.onMessage.addListener((raw: unknown, _sender: unknown, sendResponse: (r?: unknown) => void) => {
  const handle = async () => {
    if (isPopupMessage(raw)) {
      const message = raw;

      if (message.type === 'MAPS_SCRAPE_START') {
        const jobId = message.jobId ?? createJobId();

        currentJob = {
          jobId,
          startMs: Date.now(),
          totalCollected: 0,
          paused: false,
          stopped: false,
          records: []
        };

        const msgToTab: BackgroundToContentMessage = { type: 'MAPS_SCRAPE_START', jobId };
        await sendToActiveTab(msgToTab);

        sendProgressToPopup();
        sendResponse({ ok: true, jobId });
        return;
      }

      if (!currentJob || (message.jobId && currentJob.jobId !== message.jobId)) {
        sendResponse({ ok: false, reason: 'no_active_job' });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_PAUSE') {
        currentJob.paused = true;
        const msgToTab: BackgroundToContentMessage = {
          type: 'MAPS_SCRAPE_PAUSE',
          jobId: currentJob.jobId
        };
        await sendToActiveTab(msgToTab);
        sendProgressToPopup();
        sendResponse({ ok: true });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_RESUME') {
        currentJob.paused = false;
        const msgToTab: BackgroundToContentMessage = {
          type: 'MAPS_SCRAPE_RESUME',
          jobId: currentJob.jobId
        };
        await sendToActiveTab(msgToTab);
        sendProgressToPopup();
        sendResponse({ ok: true });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_STOP') {
        currentJob.stopped = true;
        const msgToTab: BackgroundToContentMessage = {
          type: 'MAPS_SCRAPE_STOP',
          jobId: currentJob.jobId
        };
        await sendToActiveTab(msgToTab);
        sendProgressToPopup();
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false, reason: 'unknown_command' });
      return;
    }

    if (isContentMessage(raw)) {
      const message = raw;

      if (!currentJob || currentJob.jobId !== message.jobId) {
        sendResponse({ ok: false, ignored: true });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_BATCH') {
        currentJob.records.push(...message.records);
        currentJob.totalCollected = currentJob.records.length;
        sendProgressToPopup();
        sendResponse({ ok: true });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_DONE') {
        currentJob.stopped = true;
        await persistJobToStorage(currentJob);
        sendProgressToPopup();
        sendResponse({ ok: true });
        return;
      }

      if (message.type === 'MAPS_SCRAPE_ERROR') {
        const err: BackgroundToPopupMessage = {
          type: 'MAPS_SCRAPE_ERROR',
          jobId: message.jobId,
          message: message.message
        };
        chrome.runtime.sendMessage(err);
        sendResponse({ ok: true });
        return;
      }

      sendResponse({ ok: false });
      return;
    }

    sendResponse({ ok: false });
  };

  void handle();
  return true;
});
