const CLEAR_CHATGPT_COOKIES = "GOPAY_CLEAR_CHATGPT_COOKIES";

if (chrome.sidePanel?.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

function isChatGPTCookie(cookie) {
  const domain = cookie.domain.replace(/^\./, "").toLowerCase();
  return domain === "chatgpt.com" || domain.endsWith(".chatgpt.com");
}

function cookieUrl(cookie) {
  const domain = cookie.domain.replace(/^\./, "");
  const scheme = cookie.secure ? "https" : "http";
  const path = cookie.path && cookie.path.startsWith("/") ? cookie.path : "/";
  return `${scheme}://${domain}${path}`;
}

async function clearChatGPTCookies() {
  const cookies = await chrome.cookies.getAll({});
  const targets = cookies.filter(isChatGPTCookie);

  const removed = await Promise.all(targets.map((cookie) => chrome.cookies.remove({
    url: cookieUrl(cookie),
    name: cookie.name,
    storeId: cookie.storeId,
  })));

  return {
    ok: true,
    found: targets.length,
    removed: removed.filter(Boolean).length,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== CLEAR_CHATGPT_COOKIES) return false;

  clearChatGPTCookies()
    .then(sendResponse)
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error?.message || "清除 Cookie 失败",
      });
    });

  return true;
});
