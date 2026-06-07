const DEFAULT_STATE = {
  enabled: true,
  autoDetect: true,
  manualMeetingMode: false,
  hasMeetingTab: false
};

const MEETING_HOST_PATTERNS = ["meet.google.com", "zoom.us"];

function isMeetingUrl(url) {
  if (!url || typeof url !== "string") {
    return false;
  }

  return MEETING_HOST_PATTERNS.some((pattern) => url.includes(pattern));
}

function getEffectiveMeetingMode(state) {
  return Boolean(state.enabled && (state.manualMeetingMode || (state.autoDetect && state.hasMeetingTab)));
}

async function getState() {
  const state = await chrome.storage.local.get(DEFAULT_STATE);
  return { ...DEFAULT_STATE, ...state };
}

async function setState(patch) {
  await chrome.storage.local.set(patch);
  const state = await getState();
  await broadcastState(state);
  return state;
}

async function toggleMeetingMode() {
  const current = await getState();
  return setState({ manualMeetingMode: !current.manualMeetingMode });
}

async function calculateHasMeetingTab() {
  const tabs = await chrome.tabs.query({});
  return tabs.some((tab) => isMeetingUrl(tab.url));
}

async function refreshMeetingPresence() {
  const hasMeetingTab = await calculateHasMeetingTab();
  const current = await getState();

  if (current.hasMeetingTab !== hasMeetingTab) {
    await setState({ hasMeetingTab });
    return;
  }

  await broadcastState(current);
}

async function sendStateToTab(tabId, state) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: "SHARESAFE_STATE",
      payload: {
        ...state,
        effectiveMeetingMode: getEffectiveMeetingMode(state)
      }
    });
  } catch (_error) {
    // Ignore tabs where content scripts cannot run.
  }
}

async function broadcastState(state) {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map((tab) => sendStateToTab(tab.id, state)));
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set(DEFAULT_STATE);
  await refreshMeetingPresence();
});

chrome.runtime.onStartup.addListener(async () => {
  await refreshMeetingPresence();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== "object") {
    return;
  }

  if (message.type === "SHARESAFE_GET_STATE") {
    getState().then((state) => {
      sendResponse({
        ...state,
        effectiveMeetingMode: getEffectiveMeetingMode(state)
      });
    });
    return true;
  }

  if (message.type === "SHARESAFE_SET_STATE") {
    setState(message.payload || {}).then((state) => {
      sendResponse({
        ...state,
        effectiveMeetingMode: getEffectiveMeetingMode(state)
      });
    });
    return true;
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "toggle-meeting-mode") {
    toggleMeetingMode();
  }
});

chrome.tabs.onCreated.addListener(() => {
  refreshMeetingPresence();
});

chrome.tabs.onRemoved.addListener(() => {
  refreshMeetingPresence();
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
  if (typeof changeInfo.url === "string" || changeInfo.status === "complete") {
    refreshMeetingPresence();
  }
});
