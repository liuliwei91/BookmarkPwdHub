// src/entrypoints/unlisted-script.ts
import { defineUnlistedScript } from 'wxt/sandbox';

export default defineUnlistedScript(() => {
  // 监听来自主页面的消息
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'checkUnlistedScript') {
      sendResponse({ status: 'Unlisted script is active' });
      return true;
    }
  });
});