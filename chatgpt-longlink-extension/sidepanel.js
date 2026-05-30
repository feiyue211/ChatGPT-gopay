const QQ_LINK = "https://qm.qq.com/q/oQyZWAnHKE";
const ADDRESS_GENERATOR_URL = "https://mockaddress.com/usa-address/";

const PAYLOAD = {
  plan_name: "chatgptplusplan",
  billing_details: { country: "ID", currency: "IDR" },
  cancel_url: "https://chatgpt.com/#pricing",
  promo_campaign: { promo_campaign_id: "plus-1-month-free", is_coupon_from_query_param: false },
  checkout_ui_mode: "hosted",
};
const PAYLOAD_DE = {
  plan_name: "chatgptplusplan",
  billing_details: { country: "DE", currency: "EUR" },
  cancel_url: "https://chatgpt.com/#pricing",
  promo_campaign: { promo_campaign_id: "plus-1-month-free", is_coupon_from_query_param: false },
  checkout_ui_mode: "hosted",
};
const PAYLOAD_EU = {
  plan_name: "chatgptplusplan",
  billing_details: { country: "FR", currency: "EUR" },
  cancel_url: "https://chatgpt.com/#pricing",
  promo_campaign: { promo_campaign_id: "plus-1-month-free", is_coupon_from_query_param: false },
  checkout_ui_mode: "hosted",
};
const PAYLOAD_GB = {
  plan_name: "chatgptplusplan",
  billing_details: { country: "GB", currency: "GBP" },
  cancel_url: "https://chatgpt.com/#pricing",
  promo_campaign: { promo_campaign_id: "plus-1-month-free", is_coupon_from_query_param: false },
  checkout_ui_mode: "hosted",
};

const $ = (id) => document.getElementById(id);

function setStatus(text, state = "ok") {
  $("statusText").textContent = text;
  const dot = document.querySelector(".dot");
  dot.classList.remove("busy", "error");
  if (state !== "ok") dot.classList.add(state);
}

function toast(text, error = false) {
  const el = $("toast");
  el.textContent = text;
  el.classList.toggle("error", error);
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
}

async function copyText(text) {
  await navigator.clipboard.writeText(String(text || ""));
}

function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch (_) {
    return false;
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = text;
  }

  if (!response.ok) {
    const message = data?.error?.message || data?.message || response.statusText || "请求失败";
    throw new Error(message);
  }
  return data;
}

async function getActiveChatGPTTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https:\/\/chatgpt\.com\//i.test(tab.url || "")) {
    throw new Error("请先打开并登录 https://chatgpt.com/，再点击按钮。");
  }
  return tab;
}

async function runInChatGPTPage(func, args = []) {
  const tab = await getActiveChatGPTTab();
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    world: "MAIN",
    func,
    args,
  });

  if (result?.result?.ok === false) {
    throw new Error(result.result.error || "页面执行失败");
  }
  if (result?.result?.ok === true) return result.result.value;
  return result?.result;
}

async function pay(button, payload = PAYLOAD, label = "GoPay") {
  button.disabled = true;
  setStatus(`${label} 生成中`, "busy");
  toast("正在生成支付链接...");

  try {
    const hostedUrl = await runInChatGPTPage(async (checkoutPayload) => {
      try {
        const sessionResponse = await fetch("/api/auth/session", { credentials: "include" });
        const session = await sessionResponse.json();
        const token = session?.accessToken;
        if (!token) throw new Error("获取登录 Token 失败，请确认 ChatGPT 已登录。");

        const checkoutResponse = await fetch("/backend-api/payments/checkout", {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(checkoutPayload),
        });
        const data = await checkoutResponse.json().catch(() => ({}));
        if (!checkoutResponse.ok) {
          throw new Error(data?.error?.message || data?.message || checkoutResponse.statusText || "付款接口请求失败");
        }

        const hostedUrl = data?.url || data?.stripe_hosted_url || data?.checkout_url;
        if (!hostedUrl) throw new Error("未找到付款链接。");
        return { ok: true, value: hostedUrl };
      } catch (error) {
        return { ok: false, error: error?.message || "生成付款链接失败" };
      }
    }, [payload]);

    if (!isSafeUrl(hostedUrl)) {
      throw new Error("返回的支付链接不安全，已阻止打开。");
    }
    await copyText(hostedUrl);
    setStatus("链接已复制", "ok");
    toast("长链接已复制，正在打开...");
    chrome.tabs.create({ url: hostedUrl });
  } catch (error) {
    setStatus("付款链接失败", "error");
    toast(error.message || "生成失败", true);
  } finally {
    button.disabled = false;
  }
}

async function getToken() {
  setStatus("获取 Token 中", "busy");
  try {
    const token = await runInChatGPTPage(async () => {
      try {
        const response = await fetch("/api/auth/session", { credentials: "include" });
        const data = await response.json();
        if (!data?.accessToken) throw new Error("获取失败，请确认 ChatGPT 已登录。");
        return { ok: true, value: data.accessToken };
      } catch (error) {
        return { ok: false, error: error?.message || "Token 获取失败" };
      }
    });
    await copyText(token);
    setStatus("Token 已复制", "ok");
    toast("AccessToken 已复制。");
  } catch (error) {
    setStatus("Token 获取失败", "error");
    toast(error.message || "获取失败", true);
  }
}

async function clearCookies(button) {
  button.disabled = true;
  setStatus("清除 Cookie 中", "busy");

  try {
    const result = await chrome.runtime.sendMessage({ type: "GOPAY_CLEAR_CHATGPT_COOKIES" });
    if (result?.ok === false) throw new Error(result.error || "清除 Cookie 失败");
    setStatus("Cookie 已清除", "ok");
    toast(`已清除 ${result?.removed || 0} 个 ChatGPT Cookie。`);
  } catch (error) {
    setStatus("Cookie 清除失败", "error");
    toast(error.message || "清除失败", true);
  } finally {
    button.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  $("payBtn").addEventListener("click", (event) => pay(event.currentTarget, PAYLOAD, "GoPay"));
  $("paypalDeBtn").addEventListener("click", (event) => pay(event.currentTarget, PAYLOAD_DE, "PayPal DE"));
  $("paypalEuBtn").addEventListener("click", (event) => pay(event.currentTarget, PAYLOAD_EU, "PayPal EU"));
  $("paypalUkBtn").addEventListener("click", (event) => pay(event.currentTarget, PAYLOAD_GB, "PayPal UK"));
  $("clearBtn").addEventListener("click", (event) => clearCookies(event.currentTarget));
  $("tokenBtn").addEventListener("click", getToken);
  $("qqBtn").addEventListener("click", () => chrome.tabs.create({ url: QQ_LINK }));
  $("addressBtn").addEventListener("click", () => chrome.tabs.create({ url: ADDRESS_GENERATOR_URL }));
});
