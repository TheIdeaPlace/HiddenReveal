// Injects reveal.js into the current tab, then calls one of its actions.

async function run(tab, action) {
  if (!tab || !tab.id) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["reveal.js"]
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (a) => window.ahx && window.ahx[a](),
      args: [action]
    });
  } catch (e) {
    // Scripts can't be injected into the extension's own sample page, which loads reveal.js
    // itself, so ask it directly. Other failures are browser pages (edge://, chrome://)
    // and the extension stores, where extensions are not allowed to run.
    chrome.runtime.sendMessage({ ahxAction: action, tabId: tab.id }).catch(() => {});
  }
}

// Toolbar button opens or closes the settings pane.
chrome.action.onClicked.addListener((tab) => run(tab, "togglePanel"));

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (!tab) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (command === "toggle-markers") run(tab, "toggleMarkers");
  else if (command === "toggle-settings") run(tab, "togglePanel");
});

// "Open sample page" button in the settings pane.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg && msg.ahxOpenSample) {
    chrome.tabs.create({
      url: chrome.runtime.getURL("sample.html"),
      index: sender.tab ? sender.tab.index + 1 : undefined
    });
  }
});
