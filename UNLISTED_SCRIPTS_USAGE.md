# WXT框架中Unlisted Scripts的正确用法

## 什么是Unlisted Scripts？

Unlisted Scripts是WXT框架中的一种特殊类型的脚本，它不会在manifest.json中被声明为content script或background script，但仍然可以访问浏览器API。它们通常用于以下场景：

1. 被其他脚本动态执行
2. 作为辅助脚本提供特定功能
3. 在特定条件下运行的脚本

## 如何创建Unlisted Script

### 1. 创建脚本文件

在`src/entrypoints/`目录下创建一个新的TypeScript文件，例如`unlisted-script.ts`：

```typescript
// src/entrypoints/unlisted-script.ts
import { defineUnlistedScript } from 'wxt/sandbox';

export default defineUnlistedScript(() => {
  console.log('Unlisted script is running');
  
  // 你的脚本逻辑
  // 可以访问browser API
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'someAction') {
      // 处理消息
      sendResponse({ result: 'Processed' });
      return true; // 保持消息通道开放
    }
  });
});
```

### 2. 导出方式

确保使用`defineUnlistedScript`函数包装你的脚本逻辑，这是WXT框架提供的专门用于定义unlisted scripts的函数。

### 3. 使用场景示例

```typescript
// 在其他脚本中调用unlisted script
import { UnlistedScriptManager } from '../utils/unlistedScriptManager';

// 调用unlisted script中的功能
UnlistedScriptManager.checkStatus().then(status => {
  console.log('Unlisted script status:', status);
});
```

## 与Content Scripts和Background Scripts的区别

| 类型 | 在manifest中声明 | 自动运行 | 可访问API | 使用场景 |
|------|------------------|----------|-----------|----------|
| Content Scripts | 是 | 是 | 有限制 | 与网页交互 |
| Background Scripts | 是 | 是 | 完整 | 扩展后台逻辑 |
| Unlisted Scripts | 否 | 否 | 完整 | 特殊用途，按需执行 |

## 注意事项

1. Unlisted scripts不会自动运行，需要通过其他脚本调用
2. 它们仍然可以访问完整的浏览器API
3. 适合用于需要特殊权限但不需要常驻后台的任务
4. 有助于优化扩展的性能，只在需要时运行