# ChatGPT 长链生成器

一个用于 Chrome / Edge 的右侧面板扩展，在浏览器侧边栏中提供 ChatGPT 相关快捷操作。

## 功能

- GoPay 支付链接生成
- PayPal DE / EU / UK 支付链接生成
- ChatGPT AccessToken 复制
- ChatGPT Cookie 清理
- QQ 群链接快捷打开
- 美国地址生成器快捷打开
- 右侧 Side Panel 展示，不自动注入网页浮窗
- 自动清理旧版网页悬浮窗残留

## 安装方式

1. 打开 Chrome / Edge 扩展管理页：
   - Chrome：`chrome://extensions/`
   - Edge：`edge://extensions/`
2. 开启“开发者模式”。
3. 点击“加载已解压的扩展程序”。
4. 选择本目录：`chatgpt-longlink-extension`。
5. 点击浏览器右上角扩展图标，右侧面板会自动打开。

## 权限说明

本扩展使用的权限如下：

| 权限                                                | 用途                                            |
| ------------------------------------------------- | --------------------------------------------- |
| `clipboardWrite`                                  | 将生成的支付链接或 AccessToken 写入剪贴板。                  |
| `cookies`                                         | 清除 `chatgpt.com` 相关 Cookie。                   |
| `scripting`                                       | 在当前打开的 ChatGPT 页面内执行支付接口和 Token 获取逻辑，复用页面登录态。 |
| `sidePanel`                                       | 在浏览器右侧面板中显示控制台界面。                             |
| `tabs`                                            | 打开支付链接、QQ 群链接和美国地址生成器页面。                      |
| `https://chatgpt.com/*`                           | 读取当前 ChatGPT 登录会话并调用支付接口。                     |
| `https://*.chatgpt.com/*`                         | 兼容 ChatGPT 子域名 Cookie 清理。                     |
| `http://chatgpt.com/*` / `http://*.chatgpt.com/*` | 兼容非 HTTPS Cookie 清理场景。                        |

扩展包含一个轻量内容脚本 `remove-floating.js`，只用于删除旧版 `gopay-container` 悬浮窗残留，不会创建网页 UI。

## 隐私说明

- 扩展不会上传用户数据到第三方服务器。
- 扩展不会保存邮箱、密码或验证码。
- 当前版本已移除验证码自动化和邮箱读取功能。
- Cookie 清理只针对 `chatgpt.com` 及其子域名。

## 文件结构

```text
manifest.json   扩展配置
background.js   后台服务，处理 Cookie 清理和侧边栏行为
sidepanel.html  右侧面板页面
sidepanel.css   右侧面板样式
sidepanel.js    右侧面板交互逻辑
remove-floating.js  删除旧版网页悬浮窗残留
```

## 注意

本项目用于个人浏览器辅助操作。使用支付相关功能前，请确认你已登录自己的 ChatGPT 账号，并自行确认支付页面信息。
