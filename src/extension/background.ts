console.log("Background service worker started");

chrome.runtime.onInstalled.addListener(() => {
  console.log("Extension installed");
  chrome.storage.local.set({ jobs: [] });
});

// Example message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Received message:", message);
  if (message.type === "PING") {
    sendResponse({ pong: true });
  }
});
