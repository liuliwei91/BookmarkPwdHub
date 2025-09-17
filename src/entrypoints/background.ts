import BookmarkService from '../utils/services'
import { Setting } from '../utils/setting'
import iconLogo from '../assets/icon.png'
import { OperType, BookmarkInfo, SyncDataInfo, RootBookmarksType, BrowserType, PasswordEntry } from '../utils/models'
import { Bookmarks } from 'wxt/browser'
import { EncryptionUtil } from '../utils/encryption'

export default defineBackground(() => {

  // 在内存中临时存储主密码（仅在会话期间有效）
  let sessionMasterPassword: string | null = null;
  
  // 主密码会话超时时间（60分钟）
  let masterPasswordTimeout: NodeJS.Timeout | null = null;
  const MASTER_PASSWORD_TIMEOUT = 60 * 60 * 1000; // 60分钟
  
  // 设置主密码会话
  function setMasterPasswordSession(password: string) {
    sessionMasterPassword = password;
    
    // 清除之前的超时
    if (masterPasswordTimeout) {
      clearTimeout(masterPasswordTimeout);
    }
    
    // 设置新的超时
    masterPasswordTimeout = setTimeout(() => {
      sessionMasterPassword = null;
    }, MASTER_PASSWORD_TIMEOUT);
  }
  
  // 清除主密码会话
  function clearMasterPasswordSession() {
    sessionMasterPassword = null;
    if (masterPasswordTimeout) {
      clearTimeout(masterPasswordTimeout);
      masterPasswordTimeout = null;
    }
  }

  // 简化版本：不需要主密码验证
  async function verifyAndSetMasterPassword(inputPassword: string): Promise<{success: boolean, error?: string}> {
    try {
      // 直接返回成功，不再需要验证主密码
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
  
  // 简化版本：检查密码是否存在（不需要主密码）
  async function checkExistingPassword(website: string, username: string, currentPassword?: string): Promise<{exists: boolean, entry?: PasswordEntry, passwordChanged?: boolean}> {
    try {
      const data = await browser.storage.local.get(['passwords']);
      const passwords: PasswordEntry[] = data.passwords || [];
      
      // 查找匹配的密码条目
      const existingEntry = passwords.find(entry => {
        try {
          const entryUrl = new URL(entry.website);
          const websiteUrl = new URL(website);
          return entryUrl.hostname === websiteUrl.hostname && entry.username === username;
        } catch (error) {
          // URL 解析失败，使用简单匹配
          return entry.website === website && entry.username === username;
        }
      });
      
      if (!existingEntry) {
        return { exists: false };
      }
      
      // 如果提供了当前密码，比较密码是否变更
      let passwordChanged = false;
      if (currentPassword) {
        try {
          // 处理加密密码标记（移除 [ENCRYPTED] 前缀）
          let cleanCurrentPassword = currentPassword;
          if (currentPassword.startsWith('[ENCRYPTED]')) {
            cleanCurrentPassword = currentPassword.substring('[ENCRYPTED]'.length);
          }
          
          // 使用简化解密获取存储的密码
          const decryptedStoredPassword = EncryptionUtil.decryptPassword(existingEntry.password);
          
          // 临时调试信息
          console.log('BookmarkPwdHub Debug Background: 密码比较', {
            storedPassword: decryptedStoredPassword.substring(0, 10) + '...',
            currentPassword: cleanCurrentPassword.substring(0, 10) + '...',
            equal: decryptedStoredPassword === cleanCurrentPassword
          });
          
          // 比較清理后的密码
          passwordChanged = decryptedStoredPassword !== cleanCurrentPassword;
          
          // 如果密码相同，但新密码是加密的，也认为没有变更（可能是在同一个网站上重复登录）
          if (!passwordChanged && currentPassword.startsWith('[ENCRYPTED]')) {
            // 对于加密密码，如果长度和格式一致，则认为可能是相同的密码
            const encryptedLength = cleanCurrentPassword.length;
            if (encryptedLength === 32 && /^[a-f0-9]{32}$/.test(cleanCurrentPassword)) {
              // 这是一个 MD5 哈希，可能是相同的密码
              passwordChanged = false;
            }
          }
        } catch (error) {
          // 解密失败，可能是新的加密格式，假设密码变更了
          passwordChanged = true;
        }
      }
      
      return {
        exists: true,
        entry: existingEntry,
        passwordChanged
      };
    } catch (error: any) {
      return { exists: false };
    }
  }
  
  // 简化版本：直接保存或更新密码（不需要主密码）
  async function saveOrUpdatePassword(website: string, username: string, password: string, isUpdate: boolean): Promise<{success: boolean, error?: string}> {
    try {
      const data = await browser.storage.local.get(['passwords']);
      let passwords: PasswordEntry[] = data.passwords || [];
      
      // 处理加密密码标记（移除 [ENCRYPTED] 前缀）
      let cleanPassword = password;
      if (password.startsWith('[ENCRYPTED]')) {
        cleanPassword = password.substring('[ENCRYPTED]'.length);
      }
      
      if (isUpdate) {
        // 更新现有密码
        const index = passwords.findIndex(entry => {
          try {
            const entryUrl = new URL(entry.website);
            const websiteUrl = new URL(website);
            return entryUrl.hostname === websiteUrl.hostname && entry.username === username;
          } catch (error) {
            return entry.website === website && entry.username === username;
          }
        });
        
        if (index !== -1) {
          // 更新密码（使用简化加密）
          passwords[index].password = EncryptionUtil.encryptPassword(cleanPassword);
          passwords[index].dateModified = Date.now();
        } else {
          return { success: false, error: '未找到要更新的密码条目' };
        }
      } else {
        // 添加新密码（使用简化加密）
        const newEntry = new PasswordEntry(
          website,
          username,
          EncryptionUtil.encryptPassword(cleanPassword),
          new URL(website).hostname
        );
        
        passwords.push(newEntry);
      }
      
      // 保存到存储
      await browser.storage.local.set({ passwords });
      
      return { success: true };
      
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  browser.runtime.onInstalled.addListener(c => {
  });

  let curOperType = OperType.NONE;
  let curBrowserType = BrowserType.CHROME;
  browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.name === 'upload') {
      curOperType = OperType.SYNC
      uploadData().then(() => {
        curOperType = OperType.NONE
        browser.action.setBadgeText({ text: "" });
        refreshLocalCount();
        sendResponse(true);
      });
    }
    if (msg.name === 'download') {
      curOperType = OperType.SYNC
      downloadData().then(() => {
        curOperType = OperType.NONE
        browser.action.setBadgeText({ text: "" });
        refreshLocalCount();
        sendResponse(true);
      });

    }
    if (msg.name === 'removeAll') {
      curOperType = OperType.REMOVE
      clearAllData().then(() => {
        curOperType = OperType.NONE
        browser.action.setBadgeText({ text: "" });
        refreshLocalCount();
        sendResponse(true);
      });

    }
    if (msg.name === 'setting') {
      browser.runtime.openOptionsPage().then(() => {
        sendResponse(true);
      });
    }
    
    // 处理设置主密码会话
    if (msg.action === 'setMasterPasswordSession') {
      setMasterPasswordSession(msg.masterPassword);
      sendResponse({ success: true });
      return true;
    }
    
    // 处理清除主密码会话
    if (msg.action === 'clearMasterPasswordSession') {
      clearMasterPasswordSession();
      sendResponse({ success: true });
      return true;
    }
    
    // 处理验证并设置主密码会话
    if (msg.action === 'verifyAndSetMasterPassword') {
      verifyAndSetMasterPassword(msg.masterPassword).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ success: false, error: error.message });
      });
      return true;
    }
    
    // 处理获取域名匹配密码的请求
    if (msg.action === "getPasswordsForDomain") {
      getPasswordsForDomain(msg.domain).then(passwords => {
        sendResponse({ passwords });
      }).catch(error => {
        sendResponse({ passwords: [] });
      });
      return true; // 保持消息通道开放
    }
    
    // 处理填充请求（来自Content Script）
    if (msg.action === "requestFill") {
      handleFillRequest(msg.entry).then(response => {
        sendResponse(response);
      }).catch(error => {
        sendResponse({ success: false, error: error.message });
      });
      return true; // 保持消息通道开放
    }
    
    // 处理检查密码是否存在
    if (msg.action === 'checkExistingPassword') {
      checkExistingPassword(msg.website, msg.username, msg.password).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ exists: false, error: error.message });
      });
      return true;
    }
    
    // 处理保存或更新密码
    if (msg.action === 'saveOrUpdatePassword') {
      saveOrUpdatePassword(msg.website, msg.username, msg.password, msg.isUpdate).then(result => {
        sendResponse(result);
      }).catch(error => {
        sendResponse({ success: false, error: error.message });
      });
      return true;
    }
    
    return true;
  });
  
  browser.bookmarks.onCreated.addListener((id, info) => {
    if (curOperType === OperType.NONE) {
      // console.log("onCreated", id, info)
      browser.action.setBadgeText({ text: "!" });
      browser.action.setBadgeBackgroundColor({ color: "#F00" });
      refreshLocalCount();
    }
  });
  browser.bookmarks.onChanged.addListener((id, info) => {
    if (curOperType === OperType.NONE) {
      // console.log("onChanged", id, info)
      browser.action.setBadgeText({ text: "!" });
      browser.action.setBadgeBackgroundColor({ color: "#F00" });
    }
  })
  browser.bookmarks.onMoved.addListener((id, info) => {
    if (curOperType === OperType.NONE) {
      // console.log("onMoved", id, info)
      browser.action.setBadgeText({ text: "!" });
      browser.action.setBadgeBackgroundColor({ color: "#F00" });
    }
  })
  browser.bookmarks.onRemoved.addListener((id, info) => {
    if (curOperType === OperType.NONE) {
      // console.log("onRemoved", id, info)
      browser.action.setBadgeText({ text: "!" });
      browser.action.setBadgeBackgroundColor({ color: "#F00" });
      refreshLocalCount();
    }
  })

  // 获取指定域名的密码
  async function getPasswordsForDomain(domain: string): Promise<PasswordEntry[]> {
    try {
      const data = await browser.storage.local.get(['passwords']);
      const passwords: PasswordEntry[] = data.passwords || [];
      
      // 过滤匹配当前域名的密码
      const matchedPasswords = passwords.filter(entry => {
        try {
          const entryUrl = new URL(entry.website);
          const entryDomain = entryUrl.hostname;
          
          // 精确匹配或子域名匹配
          return entryDomain === domain || 
                 entryDomain.endsWith('.' + domain) || 
                 domain.endsWith('.' + entryDomain);
        } catch (error) {
          // 如果 URL 解析失败，尝试简单字符串匹配
          return entry.website.includes(domain) || domain.includes(entry.website);
        }
      });
      
      return matchedPasswords;
    } catch (error) {
      return [];
    }
  }

  // 简化版本：处理填充请求（不需要主密码）
  async function handleFillRequest(entry: PasswordEntry): Promise<{success: boolean, decryptedPassword?: string, error?: string}> {
    try {
      // 使用简化解密
      const decryptedPassword = EncryptionUtil.decryptPassword(entry.password);
      
      return { success: true, decryptedPassword };
    } catch (error: any) {
      return { 
        success: false, 
        error: '密码解密失败：' + error.message 
      };
    }
  }

  // 新增：填充表单功能
  async function fillForm(entry: PasswordEntry, masterPassword?: string) {
    try {
      if (!entry.password) {
        throw new Error('Password entry is empty');
      }
      
      // 优先使用提供的主密码，其次使用会话中的主密码
      const effectiveMasterPassword = masterPassword || sessionMasterPassword;
      
      if (!effectiveMasterPassword) {
        throw new Error('主密码会话已过期，请先在设置页面验证主密码');
      }
      
      // 获取当前活动标签页
      const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (!activeTab || !activeTab.id || !activeTab.url) {
        throw new Error('No active tab found');
      }
      
      // 检查是否为限制页面
      const restrictedUrls = ['chrome://', 'edge://', 'about:', 'moz-extension://', 'chrome-extension://'];
      const isRestrictedPage = restrictedUrls.some(prefix => activeTab.url!.startsWith(prefix));
      
      if (isRestrictedPage) {
        throw new Error('Cannot access restricted pages like chrome:// or extension pages');
      }
      
      // 解密密码
      const decryptedPassword = EncryptionUtil.decryptPassword(entry.password);
      
      try {
        // 尝试发送消息到Content Script
        const response = await browser.tabs.sendMessage(activeTab.id, {
          action: "fillForm",
          entry: entry,
          decryptedPassword: decryptedPassword
        });
        
        if (response && response.success) {
          // 填充成功
        } else {
          // Content Script报告填充失败
        }
      } catch (connectionError: any) {
        // 如果连接失败，尝试注入Content Script（仅在非限制页面）
        if (!isRestrictedPage) {
          try {
            await browser.scripting.executeScript({
              target: { tabId: activeTab.id },
              files: ['content-scripts/content.js']
            });
            
            // 等待一小段时间让脚本加载
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // 再次尝试发送消息
            const retryResponse = await browser.tabs.sendMessage(activeTab.id, {
              action: "fillForm",
              entry: entry,
              decryptedPassword: decryptedPassword
            });
            
          } catch (injectError: any) {
            throw new Error('Cannot establish connection with the page. Please refresh the page and try again.');
          }
        } else {
          throw new Error('Cannot access this type of page');
        }
      }
    } catch (error: any) {
      throw error;
    }
  }

  // 修改：上传数据（包括书签和密码）
  async function uploadData() {
    try {
      let setting = await Setting.build()
      if (setting.githubToken == '') {
        throw new Error("Gist Token Not Found");
      }
      if (setting.gistID == '') {
        throw new Error("Gist ID Not Found");
      }
      if (setting.gistFileName == '') {
        throw new Error("Gist File Not Found");
      }
      
      // 获取书签数据
      let bookmarks = await getBookmarks();
      
      // 获取密码数据
      let passwordData = await browser.storage.local.get(['passwords']);
      let passwords: PasswordEntry[] = passwordData.passwords || [];
      
      // 创建同步数据对象
      let syncdata = new SyncDataInfo();
      syncdata.version = browser.runtime.getManifest().version;
      syncdata.createDate = Date.now();
      syncdata.bookmarks = formatBookmarks(bookmarks);
      syncdata.passwords = passwords;
      syncdata.browser = navigator.userAgent;
      
      // 上传到Gist
      await BookmarkService.update({
        files: {
          [setting.gistFileName]: {
            content: JSON.stringify(syncdata)
          }
        },
        description: setting.gistFileName
      });
      
      // 更新本地计数
      const bookmarkCount = getBookmarkCount(syncdata.bookmarks);
      const passwordCount = passwords.length;
      await browser.storage.local.set({ 
        remoteCount: bookmarkCount,
        remotePasswordCount: passwordCount
      });
      
      if (setting.enableNotify) {
        await browser.notifications.create({
          type: "basic",
          iconUrl: iconLogo,
          title: "数据上传",
          message: "数据上传成功"
        });
      }

    }
    catch (error: any) {
      console.error(error);
      await browser.notifications.create({
        type: "basic",
        iconUrl: iconLogo,
        title: "数据上传",
        message: `上传失败：${error.message}`
      });
    }
  }
  
  // 修改：下载数据（包括书签和密码）
  async function downloadData() {
    try {
      let gist = await BookmarkService.get();
      let setting = await Setting.build()
      if (gist) {
        let syncdata: SyncDataInfo = JSON.parse(gist);
        
        // 处理书签数据
        if (syncdata.bookmarks && syncdata.bookmarks.length > 0) {
          await clearBookmarkTree();
          await createBookmarkTree(syncdata.bookmarks);
          const bookmarkCount = getBookmarkCount(syncdata.bookmarks);
          await browser.storage.local.set({ remoteCount: bookmarkCount });
        }
        
        // 处理密码数据
        if (syncdata.passwords && syncdata.passwords.length > 0) {
          // 直接保存加密的密码数据
          await browser.storage.local.set({ passwords: syncdata.passwords });
          await browser.storage.local.set({ remotePasswordCount: syncdata.passwords.length });
        }
        
        if (setting.enableNotify) {
          await browser.notifications.create({
            type: "basic",
            iconUrl: iconLogo,
            title: "数据下载",
            message: "数据下载成功"
          });
        }
      }
      else {
        await browser.notifications.create({
          type: "basic",
          iconUrl: iconLogo,
          title: "数据下载",
          message: `下载失败：Gist文件${setting.gistFileName}未找到`
        });
      }
    }
    catch (error: any) {
      console.error(error);
      await browser.notifications.create({
        type: "basic",
        iconUrl: iconLogo,
        title: "数据下载",
        message: `下载失败：${error.message}`
      });
    }
  }

  // 修改：清空所有数据（包括书签和密码）
  async function clearAllData() {
    try {
      let setting = await Setting.build()
      if (setting.githubToken == '') {
        throw new Error("Gist Token Not Found");
      }
      if (setting.gistID == '') {
        throw new Error("Gist ID Not Found");
      }
      if (setting.gistFileName == '') {
        throw new Error("Gist File Not Found");
      }
      
      // 清空书签
      await clearBookmarkTree();
      
      // 清空密码
      await browser.storage.local.remove(['passwords']);
      
      if (curOperType === OperType.REMOVE && setting.enableNotify) {
        await browser.notifications.create({
          type: "basic",
          iconUrl: iconLogo,
          title: "清空数据",
          message: "数据清空成功"
        });
      }
    }
    catch (error: any) {
      console.error(error);
      await browser.notifications.create({
        type: "basic",
        iconUrl: iconLogo,
        title: "清空数据",
        message: `清空失败：${error.message}`
      });
    }
  }

  async function getBookmarks() {
    let bookmarkTree: BookmarkInfo[] = await browser.bookmarks.getTree();
    if (bookmarkTree && bookmarkTree[0].id === "root________") {
      curBrowserType = BrowserType.FIREFOX;
    }
    else {
      curBrowserType = BrowserType.CHROME;
    }
    return bookmarkTree;
  }

  async function clearBookmarkTree() {
    try {
      let setting = await Setting.build()
      if (setting.githubToken == '') {
        throw new Error("Gist Token Not Found");
      }
      if (setting.gistID == '') {
        throw new Error("Gist ID Not Found");
      }
      if (setting.gistFileName == '') {
        throw new Error("Gist File Not Found");
      }
      let bookmarks = await getBookmarks();
      let tempNodes: BookmarkInfo[] = [];
      bookmarks[0].children?.forEach(c => {
        c.children?.forEach(d => {
          tempNodes.push(d)
        })
      });
      if (tempNodes.length > 0) {
        for (let node of tempNodes) {
          if (node.id) {
            await browser.bookmarks.removeTree(node.id)
          }
        }
      }
    }
    catch (error: any) {
      console.error(error);
      throw error;
    }
  }

  async function createBookmarkTree(bookmarkList: BookmarkInfo[] | undefined) {
    if (bookmarkList == null) {
      return;
    }
    for (let i = 0; i < bookmarkList.length; i++) {
      let node = bookmarkList[i];
      if (node.title == RootBookmarksType.MenuFolder
        || node.title == RootBookmarksType.MobileFolder
        || node.title == RootBookmarksType.ToolbarFolder
        || node.title == RootBookmarksType.UnfiledFolder) {
        if (curBrowserType == BrowserType.FIREFOX) {
          switch (node.title) {
            case RootBookmarksType.MenuFolder:
              node.children?.forEach(c => c.parentId = "menu________");
              break;
            case RootBookmarksType.MobileFolder:
              node.children?.forEach(c => c.parentId = "mobile______");
              break;
            case RootBookmarksType.ToolbarFolder:
              node.children?.forEach(c => c.parentId = "toolbar_____");
              break;
            case RootBookmarksType.UnfiledFolder:
              node.children?.forEach(c => c.parentId = "unfiled_____");
              break;
            default:
              node.children?.forEach(c => c.parentId = "unfiled_____");
              break;
          }
        } else {
          switch (node.title) {
            case RootBookmarksType.MobileFolder:
              node.children?.forEach(c => c.parentId = "3");
              break;
            case RootBookmarksType.ToolbarFolder:
              node.children?.forEach(c => c.parentId = "1");
              break;
            case RootBookmarksType.UnfiledFolder:
            case RootBookmarksType.MenuFolder:
              node.children?.forEach(c => c.parentId = "2");
              break;
            default:
              node.children?.forEach(c => c.parentId = "2");
              break;
          }
        }
        await createBookmarkTree(node.children);
        continue;
      }

      let res: Bookmarks.BookmarkTreeNode = { id: '', title: '' };
      try {
        /* 处理firefox中创建 chrome://chrome-urls/ 格式的书签会报错的问题 */
        res = await browser.bookmarks.create({
          parentId: node.parentId,
          title: node.title,
          url: node.url
        });
      } catch (err) {
        console.error(res, err);
      }
      if (res.id && node.children && node.children.length > 0) {
        node.children.forEach(c => c.parentId = res.id);
        await createBookmarkTree(node.children);
      }
    }
  }

  function getBookmarkCount(bookmarkList: BookmarkInfo[] | undefined) {
    let count = 0;
    if (bookmarkList) {
      bookmarkList.forEach(c => {
        if (c.url) {
          count = count + 1;
        }
        else {
          count = count + getBookmarkCount(c.children);
        }
      });
    }
    return count;
  }

  async function refreshLocalCount() {
    let bookmarkList = await getBookmarks();
    const count = getBookmarkCount(bookmarkList);
    await browser.storage.local.set({ localCount: count });
  }


  function formatBookmarks(bookmarks: BookmarkInfo[]): BookmarkInfo[] | undefined {
    if (bookmarks[0].children) {
      for (let a of bookmarks[0].children) {
        switch (a.id) {
          case "1":
          case "toolbar_____":
            a.title = RootBookmarksType.ToolbarFolder;
            break;
          case "menu________":
            a.title = RootBookmarksType.MenuFolder;
            break;
          case "2":
          case "unfiled_____":
            a.title = RootBookmarksType.UnfiledFolder;
            break;
          case "3":
          case "mobile______":
            a.title = RootBookmarksType.MobileFolder;
            break;
        }
      }
    }

    let a = format(bookmarks[0]);
    return a.children;
  }

  function format(b: BookmarkInfo): BookmarkInfo {
    b.dateAdded = undefined;
    b.dateGroupModified = undefined;
    b.id = undefined;
    b.index = undefined;
    b.parentId = undefined;
    b.type = undefined;
    b.unmodifiable = undefined;
    if (b.children && b.children.length > 0) {
      b.children?.map(c => format(c))
    }
    return b;
  }

});