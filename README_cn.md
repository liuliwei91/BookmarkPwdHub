
<!-- PROJECT LOGO -->
<br />
<p align="center">
  <a href="https://github.com/liuliwei91/BookmarkPwdHub">
    <img src="images/icon128.png" alt="BookmarkPwdHub" >
  </a>

  <h1 align="center">BookmarkPwdHub</h1>
  <p align="center">
    BookmarkPwdHub 是一款安全的密码管理器浏览器扩展，可以跨设备同步您的密码和书签。
    <br />
    <a href="https://github.com/liuliwei91/BookmarkPwdHub/issues">反馈问题</a>
    ·
    <a href="/README_cn.md">简体中文</a>
    ·
    <a href="/README.md">English</a>
  </p>
</p>

<!-- TABLE OF CONTENTS -->
<details open="open">
  <summary><h2 style="display: inline-block">目录</h2></summary>
  <ol>
    <li><a href="#关于">关于</a></li>
    <li><a href="#功能">功能</a></li>
    <li><a href="#下载安装">下载安装</a></li>
    <li><a href="#使用方法">使用方法</a></li>
    <li><a href="#待实现的功能">待实现的功能</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
## 关于
# 本项目未上架谷歌商店，请下载Releases中的压缩包解压后，使用谷歌开发者模式加载。 

本项目 fork 自[BookmarkHub](https://github.com/dudor/BookmarkHub)

BookmarkPwdHub 是一款安全的密码管理器浏览器扩展，帮助您在不同浏览器和设备之间管理和同步密码及书签。

适用于各大主流浏览器，如 Chrome、Firefox、Microsoft Edge 等。

它使用 GitHub 的 Gist 来安全存储加密的密码数据和书签，通过 AES 加密确保您的敏感信息安全。

![BookmarkPwdHub](images/3.gif)

![BookmarkPwdHub](images/1.png)

![BookmarkPwdHub](images/2.png)

## 功能
* **安全密码管理**：使用 AES 加密存储和管理密码
* **自动表单填充**：自动填充网站登录表单
* **跨设备同步**：在浏览器和设备之间同步密码和书签
* **无需注册**：只需要使用您的 GitHub 账号 Token 和 Gist
* **多语言支持**：支持 11 种语言
* **书签管理**：与密码一起导入、导出和同步书签
* **离线访问**：即使在离线状态下也能访问加密数据

## 下载安装
> 本扩展需要将数据存储到 GitHub Gist 中，所以请确保有 GitHub 账号。

### 从源码安装（开发版）
1. 克隆此仓库
2. 安装依赖：`pnpm install`
3. 为您的浏览器构建：
   - Chrome：`pnpm run build`
   - Firefox：`pnpm run build:firefox`
4. 在浏览器的开发者模式中加载扩展

### 浏览器商店（即将推出）
* Chrome 网上应用店
* Firefox 附加组件
* Microsoft Edge 附加组件
* 其他基于 Chromium 的浏览器

<!-- USAGE EXAMPLES -->
## 使用方法

### 初始设置
1. [登录 GitHub](https://github.com/login) - 如果没有账号，请[点此注册](https://github.com/join)
2. [创建个人访问令牌](https://github.com/settings/tokens/new)，需要 gist 权限
3. [创建私有 gist](https://gist.github.com) - **重要：使用私有 gist 保护数据安全**
4. 安装 BookmarkPwdHub 扩展
5. 打开扩展设置并配置：
   - GitHub Token
   - Gist ID
   - Gist 文件名

### 密码管理
1. 通过密码管理标签页添加密码条目
2. 在网站上使用自动填充功能
3. 使用上传/下载功能在设备间同步数据

### 安全最佳实践
- 保护好您的 GitHub token
- 仅使用私有 gist
- 定期备份数据



<!-- LICENSE -->
## License

See `LICENSE` for more information.

<!-- CONTACT -->
## Contact

liuliwei91

Project Link: [https://github.com/liuliwei91/BookmarkPwdHub](https://github.com/liuliwei91/BookmarkPwdHub)



