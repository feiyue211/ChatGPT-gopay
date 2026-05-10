const QQ_LINK = "https://qm.qq.com/q/oQyZWAnHKE";
const ADDRESS_GENERATOR_URL = "https://mockaddress.com/usa-address/";

const PAYLOAD = {
  plan_name: "chatgptplusplan",
  billing_details: { country: "ID", currency: "IDR" },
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

async function getSessionToken() {
  const data = await fetchJson("https://chatgpt.com/api/auth/session", { credentials: "include" });
  const token = data?.accessToken;
  if (!token) throw new Error("获取登录 Token 失败，请确认 ChatGPT 已登录。");
  return token;
}

async function pay(button) {
  button.disabled = true;
  setStatus("GoPay 生成中", "busy");
  toast("正在生成支付链接...");

  try {
    const token = await getSessionToken();
    const data = await fetchJson("https://chatgpt.com/backend-api/payments/checkout", {
      method: "POST",
      credentials: "include",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(PAYLOAD),
    });

    const hostedUrl = data?.url || data?.stripe_hosted_url || data?.checkout_url;
    if (!hostedUrl) throw new Error("未找到付款链接。");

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
    const token = await getSessionToken();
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
  $("payBtn").addEventListener("click", (event) => pay(event.currentTarget));
  $("clearBtn").addEventListener("click", (event) => clearCookies(event.currentTarget));
  $("tokenBtn").addEventListener("click", getToken);
  $("qqBtn").addEventListener("click", () => chrome.tabs.create({ url: QQ_LINK }));
  $("addressBtn").addEventListener("click", () => chrome.tabs.create({ url: ADDRESS_GENERATOR_URL }));
});
