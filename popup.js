const enabledEl = document.getElementById("enabled");
const autoDetectEl = document.getElementById("autoDetect");
const manualMeetingModeEl = document.getElementById("manualMeetingMode");
const detectedEl = document.getElementById("detected");
const activeEl = document.getElementById("active");

function updateView(state) {
  enabledEl.checked = Boolean(state.enabled);
  autoDetectEl.checked = Boolean(state.autoDetect);
  manualMeetingModeEl.checked = Boolean(state.manualMeetingMode);

  detectedEl.textContent = state.hasMeetingTab ? "Yes" : "No";
  activeEl.textContent = state.effectiveMeetingMode ? "Yes" : "No";
}

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve(null);
        return;
      }

      resolve(response);
    });
  });
}

async function refresh() {
  const state = await sendMessage({ type: "SHARESAFE_GET_STATE" });
  if (state) {
    updateView(state);
  }
}

async function handleToggle() {
  const payload = {
    enabled: enabledEl.checked,
    autoDetect: autoDetectEl.checked,
    manualMeetingMode: manualMeetingModeEl.checked
  };

  const state = await sendMessage({
    type: "SHARESAFE_SET_STATE",
    payload
  });

  if (state) {
    updateView(state);
  }
}

enabledEl.addEventListener("change", handleToggle);
autoDetectEl.addEventListener("change", handleToggle);
manualMeetingModeEl.addEventListener("change", handleToggle);

document.addEventListener("DOMContentLoaded", refresh);
