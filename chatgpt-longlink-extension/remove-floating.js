(() => {
  "use strict";

  const FLOATING_SELECTORS = [
    "#gopay-container",
    "#gopay-checkout-tip",
    "#gopay-style",
  ];

  function removeFloatingWidget() {
    for (const selector of FLOATING_SELECTORS) {
      document.querySelectorAll(selector).forEach((node) => node.remove());
    }
  }

  removeFloatingWidget();

  const observer = new MutationObserver(removeFloatingWidget);
  const start = () => {
    removeFloatingWidget();
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  };

  if (document.documentElement) {
    start();
  } else {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  }
})();
