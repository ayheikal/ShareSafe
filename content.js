const MASKED_TITLE = "🔒 Tab";
const OVERLAY_ID = "sharesafe-privacy-overlay";
const TRANSPARENT_FAVICON =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

const TITLE_DESCRIPTOR = Object.getOwnPropertyDescriptor(Document.prototype, "title");
const nativeTitleGet = TITLE_DESCRIPTOR?.get;
const nativeTitleSet = TITLE_DESCRIPTOR?.set;

let latestRealTitle = "";
let titleHookInstalled = false;
let state = {
  enabled: false,
  effectiveMeetingMode: false
};

function isMeetingPage() {
  const host = window.location.hostname;
  return host.includes("meet.google.com") || host.includes("zoom.us");
}

function readCurrentTitle() {
  if (typeof nativeTitleGet === "function") {
    return nativeTitleGet.call(document);
  }
  return document.title;
}

function writeTitle(value) {
  if (typeof nativeTitleSet === "function") {
    nativeTitleSet.call(document, value);
    return;
  }
  document.title = value;
}

function ensureOverlay() {
  if (document.getElementById(OVERLAY_ID)) {
    return;
  }

  const overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.style.position = "fixed";
  overlay.style.inset = "0";
  overlay.style.zIndex = "2147483647";
  overlay.style.pointerEvents = "none";
  overlay.style.backdropFilter = "blur(14px)";
  overlay.style.webkitBackdropFilter = "blur(14px)";
  overlay.style.background = "rgba(32, 36, 42, 0.2)";

  const attach = () => {
    if (!document.body) {
      return;
    }
    document.body.appendChild(overlay);
  };

  if (document.body) {
    attach();
  } else {
    document.addEventListener("DOMContentLoaded", attach, { once: true });
  }
}

function removeOverlay() {
  const overlay = document.getElementById(OVERLAY_ID);
  if (overlay) {
    overlay.remove();
  }
}

function shouldBlurPage() {
  return state.effectiveMeetingMode && !isMeetingPage();
}

function getFaviconLinks() {
  return Array.from(document.querySelectorAll('link[rel~="icon"], link[rel*="icon"]'));
}

function applyFaviconPrivacy() {
  if (!state.enabled) {
    restoreFavicon();
    return;
  }

  const links = getFaviconLinks();

  if (links.length === 0) {
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = TRANSPARENT_FAVICON;
    icon.dataset.sharesafeGenerated = "1";
    document.head?.appendChild(icon);
    return;
  }

  links.forEach((link) => {
    if (!link.dataset.sharesafeOriginalHref) {
      link.dataset.sharesafeOriginalHref = link.getAttribute("href") || "";
    }

    if (link.getAttribute("href") !== TRANSPARENT_FAVICON) {
      link.setAttribute("href", TRANSPARENT_FAVICON);
    }
  });
}

function restoreFavicon() {
  const links = getFaviconLinks();

  links.forEach((link) => {
    if (link.dataset.sharesafeGenerated === "1") {
      link.remove();
      return;
    }

    if (Object.prototype.hasOwnProperty.call(link.dataset, "sharesafeOriginalHref")) {
      const originalHref = link.dataset.sharesafeOriginalHref;
      if (originalHref) {
        link.setAttribute("href", originalHref);
      } else {
        link.removeAttribute("href");
      }

      delete link.dataset.sharesafeOriginalHref;
    }
  });
}

function applyTitlePrivacy() {
  if (!state.enabled) {
    writeTitle(latestRealTitle || readCurrentTitle());
    return;
  }

  const current = readCurrentTitle();
  if (current !== MASKED_TITLE) {
    latestRealTitle = current;
  }

  writeTitle(MASKED_TITLE);
}

function applyBlurPrivacy() {
  if (shouldBlurPage()) {
    ensureOverlay();
    return;
  }

  removeOverlay();
}

function installTitleHook() {
  if (titleHookInstalled || !TITLE_DESCRIPTOR || !nativeTitleGet || !nativeTitleSet) {
    return;
  }

  titleHookInstalled = true;

  Object.defineProperty(document, "title", {
    configurable: true,
    enumerable: TITLE_DESCRIPTOR.enumerable,
    get() {
      if (state.enabled) {
        return MASKED_TITLE;
      }
      return nativeTitleGet.call(document);
    },
    set(value) {
      if (!state.enabled) {
        nativeTitleSet.call(document, value);
        return;
      }

      latestRealTitle = String(value);
      nativeTitleSet.call(document, MASKED_TITLE);
    }
  });
}

function installTitleObserver() {
  const observer = new MutationObserver(() => {
    if (!state.enabled) {
      return;
    }

    const current = readCurrentTitle();
    if (current !== MASKED_TITLE) {
      latestRealTitle = current;
      writeTitle(MASKED_TITLE);
    }
  });

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true
  });
}

function applyPrivacy() {
  applyTitlePrivacy();
  applyFaviconPrivacy();
  applyBlurPrivacy();
}

chrome.runtime.onMessage.addListener((message) => {
  if (!message || message.type !== "SHARESAFE_STATE") {
    return;
  }

  state = {
    enabled: Boolean(message.payload?.enabled),
    effectiveMeetingMode: Boolean(message.payload?.effectiveMeetingMode)
  };

  applyPrivacy();
});

function init() {
  latestRealTitle = readCurrentTitle() || latestRealTitle;
  installTitleHook();
  installTitleObserver();

  const faviconObserver = new MutationObserver(() => {
    if (!state.enabled) {
      return;
    }

    applyFaviconPrivacy();
  });

  faviconObserver.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["rel", "href"]
  });

  chrome.runtime.sendMessage({ type: "SHARESAFE_GET_STATE" }, (incomingState) => {
    if (chrome.runtime.lastError || !incomingState) {
      return;
    }

    state = {
      enabled: Boolean(incomingState.enabled),
      effectiveMeetingMode: Boolean(incomingState.effectiveMeetingMode)
    };

    applyPrivacy();
  });
}

init();
