
<!-- PROJECT LOGO -->
<br />
<p align="center">
  <a href="https://github.com/liuliwei91/BookmarkPwdHub">
    <img src="images/icon128.png" alt="BookmarkPwdHub" >
  </a>

  <h1 align="center">BookmarkPwdHub</h1>
  <p align="center">
    BookmarkPwdHub is a secure password manager browser extension that syncs your passwords and bookmarks across devices.
    <br />
    <a href="https://github.com/liuliwei91/BookmarkPwdHub/issues">Feedback</a>
    ·
    <a href="/README_cn.md">简体中文</a>
    ·
    <a href="/README.md">English</a>
  </p>
</p>

<!-- TABLE OF CONTENTS -->
<details open="open">
  <summary><h2 style="display: inline-block">Table of Contents</h2></summary>
  <ol>
    <li><a href="#about-the-project">About The Project</a></li>
    <li><a href="#features">Features</a></li>
    <li><a href="#installation">Installation</a></li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
## About The Project 
# This project is not available on Google Play. Please download the compressed package from the Releases section, extract it, and load it using Google's Developer Mode.

This project fork from [BookmarkHub](https://github.com/dudor/BookmarkHub)

BookmarkPwdHub is a secure password manager browser extension that helps you manage and synchronize your passwords and bookmarks across different browsers and devices.

Supports major browsers such as Chrome, Firefox, Microsoft Edge, and more.

It uses GitHub's Gist to securely store encrypted password data and bookmarks, ensuring your sensitive information is protected with AES encryption.

![BookmarkPwdHub](images/3.gif)

![BookmarkPwdHub](images/1.png)

![BookmarkPwdHub](images/2.png)

## Features
* **Secure Password Management**: Store and manage passwords with AES encryption
* **Auto-fill Forms**: Automatically fill login forms on websites
* **Cross-device Sync**: Synchronize passwords and bookmarks across browsers and devices
* **No Registration Required**: Uses your GitHub account's Token and Gist
* **Multi-language Support**: Available in 11 languages
* **Bookmark Management**: Import, export, and sync bookmarks alongside passwords


## Installation
> This extension requires data to be stored in GitHub Gist, so make sure you have a GitHub account.

### From Source (Development)
1. Clone this repository
2. Install dependencies: `pnpm install`
3. Build for your browser:
   - Chrome: `pnpm run build`
   - Firefox: `pnpm run build:firefox`
4. Load the extension in your browser's developer mode

### Browser Stores (Coming Soon)
* Chrome Web Store
* Firefox Add-ons
* Microsoft Edge Add-ons
* Other Chromium-based browsers

<!-- USAGE EXAMPLES -->
## Usage

### Initial Setup
1. [Login to GitHub](https://github.com/login) - If you don't have an account, [register here](https://github.com/join)
2. [Create a personal access token](https://github.com/settings/tokens/new) with gist permissions
3. [Create a private gist](https://gist.github.com) - **Important: Use a private gist to keep your data secure**
4. Install BookmarkPwdHub extension
5. Open extension settings and configure:
   - GitHub Token
   - Gist ID
   - Gist filename

### Password Management
1. Add password entries through the password management tab
2. Use auto-fill feature on websites
3. Sync your data across devices using the upload/download functions

### Security Best Practices
- Keep your GitHub token secure
- Use private gists only
- Regularly backup your data

<!-- LICENSE -->
## License

See `LICENSE` for more information.



<!-- CONTACT -->
## Contact

liuliwei91

Project Link: [https://github.com/liuliwei91/BookmarkPwdHub](https://github.com/liuliwei91/BookmarkPwdHub)



