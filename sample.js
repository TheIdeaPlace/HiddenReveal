// Lets the extension's keyboard shortcuts and toolbar button work on the sample page.
let myTabId = null;
chrome.tabs.getCurrent((t) => { myTabId = t ? t.id : null; });

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.ahxAction && msg.tabId === myTabId && window.ahx && window.ahx[msg.ahxAction]) {
    window.ahx[msg.ahxAction]();
  }
});

document.getElementById("open-settings").addEventListener("click", () => window.ahx.togglePanel());
document.getElementById("toggle-markers").addEventListener("click", () => window.ahx.toggleMarkers());
