import { defineContentScript } from 'wxt/sandbox';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_end',
  main() {
    interface PasswordEntry {
      id: string;
      website: string;
      username: string;
      password: string; // 加密的密码
      title: string;
      notes: string;
      dateCreated: number;
      dateModified: number;
    }

    let matchedPasswords: PasswordEntry[] = [];
    let fillButton: HTMLElement | null = null;
    let savePrompt: HTMLElement | null = null;
    
    // 用于跟踪表单数据
    let lastDetectedCredentials: {
      username: string;
      password: string;
      website: string;
      form: HTMLFormElement;
    } | null = null;
    
    // 存储键名
    const PENDING_CREDENTIALS_KEY = 'bookmarkpwdhub_pending_credentials';
    const CREDENTIALS_TIMESTAMP_KEY = 'bookmarkpwdhub_credentials_timestamp';
    const CREDENTIALS_TIMEOUT = 30000; // 30秒超时

    // 检测页面上的登录表单
    function detectLoginForm(): HTMLElement[] {
      const forms = document.querySelectorAll('form');
      const loginForms: HTMLElement[] = [];
      
      forms.forEach(form => {
        const usernameFields = form.querySelectorAll('input[type="text"], input[type="email"], input[name*="user"], input[name*="email"], input[id*="user"], input[id*="email"]');
        const passwordFields = form.querySelectorAll('input[type="password"]');
        
        if (usernameFields.length > 0 && passwordFields.length > 0) {
          loginForms.push(form);
        }
      });
      
      // 如果没有找到标准表单，尝试查找独立的用户名/密码输入框
      if (loginForms.length === 0) {
        const passwordFields = document.querySelectorAll('input[type="password"]');
        passwordFields.forEach(field => {
          const parent = field.closest('form') || field.parentElement;
          if (parent) {
            const usernameFields = parent.querySelectorAll('input[type="text"], input[type="email"]');
            if (usernameFields.length > 0) {
              loginForms.push(parent);
            }
          }
        });
      }
      
      return loginForms;
    }
    
    // 监听表单提交和密码输入
    function setupFormListeners() {
      
      // 检查是否在限制页面
      const restrictedUrls = ['chrome://', 'edge://', 'about:', 'moz-extension://', 'chrome-extension://'];
      const isRestrictedPage = restrictedUrls.some(prefix => window.location.href.startsWith(prefix));
      
      if (isRestrictedPage) {
        return;
      }
      
      // 监听所有表单的提交事件
      document.addEventListener('submit', handleFormSubmit, true);
      
      // 监听密码输入框的变化
      document.addEventListener('input', handlePasswordInput, true);
      
      // 监听点击事件（处理非表单提交的情况）
      document.addEventListener('click', handleClick, true);
      
      // 监听键盘事件（Enter键提交）
      document.addEventListener('keydown', handleKeyDown, true);
      
      // 监听页面动态变化，处理单页面应用
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                // 棆查新添加的表单
                const forms = element.querySelectorAll ? element.querySelectorAll('form') : [];
                forms.forEach(form => {
                  if (!form.hasAttribute('data-bookmarkpwdhub-monitored')) {
                    setupFormSubmitListener(form as HTMLFormElement);
                  }
                });
              }
            });
          }
        });
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
      
      // 为现有表单设置监听器
      const existingForms = document.querySelectorAll('form');
      existingForms.forEach(form => {
        setupFormSubmitListener(form as HTMLFormElement);
      });
      
      // 检查现有的登录表单
      const loginForms = detectLoginForm();
      if (loginForms.length > 0) {
        // 检测到登录表单
      }
    }
    
    // 处理键盘事件（Enter键提交）
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Enter') {
        const target = event.target as HTMLElement;
        
        // 检查是否在密码或用户名输入框中按了Enter
        if (target.tagName === 'INPUT') {
          const input = target as HTMLInputElement;
          const form = input.closest('form');
          
          if (form) {
            console.log('BookmarkPwdHub Debug: Enter键提交被触发');
            
            const credentials = extractFormCredentials(form);
            if (credentials) {
              console.log('BookmarkPwdHub Debug: Enter键提交 - 保存凭据');
              savePendingCredentials(credentials).then(() => {
                // 设置延时检查
                setTimeout(() => checkAndShowPendingCredentials(), 1500);
                setTimeout(() => checkAndShowPendingCredentials(), 3500);
                setTimeout(() => checkAndShowPendingCredentials(), 5500);
              });
            }
          }
        }
      }
    }
    
    // 为单个表单设置提交监听器
    function setupFormSubmitListener(form: HTMLFormElement) {
      if (form.hasAttribute('data-bookmarkpwdhub-monitored')) {
        return;
      }
      
      form.setAttribute('data-bookmarkpwdhub-monitored', 'true');
      
      form.addEventListener('submit', (e) => {
        handleFormSubmit(e);
      });
    }
    
    // 处理表单提交
    function handleFormSubmit(event: Event) {
      console.log('BookmarkPwdHub Debug: 表单提交被触发', event);
      
      const form = event.target as HTMLFormElement;
      if (!form || form.tagName !== 'FORM') {
        console.log('BookmarkPwdHub Debug: 非表单元素，忽略');
        return;
      }
      
      console.log('BookmarkPwdHub Debug: 正在提取表单数据...');
      
      // 提取表单数据
      const credentials = extractFormCredentials(form);
      console.log('BookmarkPwdHub Debug: 提取的凭据', credentials);
      
      if (credentials) {
        console.log('BookmarkPwdHub Debug: 正在保存凭据到本地存储...');
        
        // 立即保存凭据到本地存储，防止页面跳转丢失
        savePendingCredentials(credentials).then(() => {
          console.log('BookmarkPwdHub Debug: 凭据已保存，设置延时检查...');
          
          // 设置多个延时检查，应对不同的跳转时间
          setTimeout(() => {
            console.log('BookmarkPwdHub Debug: 执行第1次检查...');
            checkAndShowPendingCredentials();
          }, 1000);
          setTimeout(() => {
            console.log('BookmarkPwdHub Debug: 执行第2次检查...');
            checkAndShowPendingCredentials();
          }, 3000);
          setTimeout(() => {
            console.log('BookmarkPwdHub Debug: 执行第3次检查...');
            checkAndShowPendingCredentials();
          }, 5000);
        }).catch(error => {
          console.log('BookmarkPwdHub Debug: 保存凭据失败', error);
        });
      } else {
        console.log('BookmarkPwdHub Debug: 未提取到有效凭据');
      }
    }
    
    // 处理密码输入变化（增强版）
    function handlePasswordInput(event: Event) {
      const input = event.target as HTMLInputElement;
      
      // 检查是否为密码相关字段
      const isPasswordField = input.type === 'password' || 
                             input.name?.toLowerCase().includes('password') ||
                             input.name?.toLowerCase().includes('pass') ||
                             input.name?.toLowerCase().includes('pwd');
      
      if (!isPasswordField || !input.value) {
        return;
      }
      
      const form = input.closest('form') || input.parentElement;
      if (!form) {
        return;
      }
      
      // 提取当前表单的凭据
      const credentials = extractFormCredentials(form);
      if (credentials && credentials.password.length >= 1) {
        lastDetectedCredentials = {
          ...credentials,
          form: form as HTMLFormElement
        };
        
        // 如果密码长度大于等于6位，立即保存凭据（适应快速登录场景）
        if (credentials.password.length >= 6) {
          console.log('BookmarkPwdHub Debug: 密码输入达到6位，立即保存凭据');
          
          // 检查是否是用户手动输入（而非自动填充）
          const isUserInput = !input.dataset.autoFilled;
          
          if (isUserInput) {
            // 立即保存凭据到本地存储
            savePendingCredentials({
              username: credentials.username,
              password: credentials.password,
              website: credentials.website
            }).then(() => {
              console.log('BookmarkPwdHub Debug: 密码输入凭据已保存');
            }).catch(error => {
              console.log('BookmarkPwdHub Debug: 密码输入保存失败', error);
            });
          }
        }
      }
    }
    
    // 处理点击事件（处理非表单提交的情况）
    function handleClick(event: Event) {
      console.log('BookmarkPwdHub Debug: 点击事件被触发', event.target);
      
      const target = event.target as HTMLElement;
      
      // 检查是否点击了提交按钮或登录按钮
      if (target.tagName === 'BUTTON' || target.tagName === 'INPUT') {
        const buttonElement = target as HTMLInputElement | HTMLButtonElement;
        const buttonText = (buttonElement.textContent || buttonElement.value || '').toLowerCase();
        const buttonType = buttonElement.type?.toLowerCase();
        
        console.log('BookmarkPwdHub Debug: 按钮信息', {
          tagName: target.tagName,
          buttonText,
          buttonType,
          textContent: buttonElement.textContent,
          value: buttonElement.value
        });
        
        // 检查是否是提交按钮（更智能的检测逻辑）
        const isSubmitButton = buttonType === 'submit' || 
                              (
                                (buttonType === 'button' || !buttonType) && (
                                  buttonText.includes('登录') ||
                                  buttonText.includes('登陆') ||
                                  buttonText.includes('login') ||
                                  buttonText.includes('sign in') ||
                                  buttonText.includes('提交') ||
                                  buttonText.includes('submit') ||
                                  buttonElement.id?.toLowerCase().includes('login') ||
                                  buttonElement.className?.toLowerCase().includes('login')
                                )
                              );
        
        console.log('BookmarkPwdHub Debug: 是否为提交按钮', isSubmitButton);
        
        if (isSubmitButton) {
          console.log('BookmarkPwdHub Debug: 检测到提交按钮点击');
          
          if (lastDetectedCredentials) {
            console.log('BookmarkPwdHub Debug: 使用上次检测到的凭据', lastDetectedCredentials);
            
            // 立即保存凭据到本地存储
            savePendingCredentials(lastDetectedCredentials).then(() => {
              console.log('BookmarkPwdHub Debug: 点击凭据已保存，设置延时检查...');
              
              // 设置多个延时检查
              setTimeout(() => {
                console.log('BookmarkPwdHub Debug: 点击-执行第1次检查...');
                checkAndShowPendingCredentials();
              }, 2000);
              setTimeout(() => {
                console.log('BookmarkPwdHub Debug: 点击-执行第2次检查...');
                checkAndShowPendingCredentials();
              }, 4000);
              setTimeout(() => {
                console.log('BookmarkPwdHub Debug: 点击-执行第3次检查...');
                checkAndShowPendingCredentials();
              }, 6000);
            }).catch(error => {
              console.log('BookmarkPwdHub Debug: 点击保存凭据失败', error);
            });
          } else {
            console.log('BookmarkPwdHub Debug: 没有上次检测的凭据，尝试从按钮父表单提取');
            
            // 尝试从按钮的父表单提取凭据
            const form = buttonElement.closest('form');
            if (form) {
              console.log('BookmarkPwdHub Debug: 找到父表单，提取凭据...');
              const credentials = extractFormCredentials(form);
              console.log('BookmarkPwdHub Debug: 从父表单提取的凭据', credentials);
              
              if (credentials) {
                savePendingCredentials(credentials).then(() => {
                  console.log('BookmarkPwdHub Debug: 父表单凭据已保存');
                  setTimeout(() => checkAndShowPendingCredentials(), 2000);
                  setTimeout(() => checkAndShowPendingCredentials(), 4000);
                  setTimeout(() => checkAndShowPendingCredentials(), 6000);
                });
              } else {
                console.log('BookmarkPwdHub Debug: 从父表单未提取到有效凭据');
              }
            } else {
              console.log('BookmarkPwdHub Debug: 未找到父表单');
            }
          }
        }
      }
    }
    
    // 提取表单凭据（增强版）
    function extractFormCredentials(form: HTMLElement): {
      username: string;
      password: string;
      website: string;
    } | null {
      console.log('BookmarkPwdHub Debug: 开始提取表单凭据', form);
      
      // 查找用户名字段（扩大查找范围，包括更多常见字段名）
      const usernameSelectors = [
        'input[name="account"]',        // 优先查找 account 字段
        'input[name="username"]',       // 传统 username 字段
        'input[name="email"]',          // 邮箱字段
        'input[name="loginAccount"]',   // 登录账号字段
        'input[type="text"]',           // 所有文本输入框
        'input[type="email"]',          // 邮箱类型输入框
        'input[name*="user"]',          // 包含 user 的字段
        'input[name*="email"]',         // 包含 email 的字段
        'input[name*="login"]',         // 包含 login 的字段
        'input[name*="account"]',       // 包含 account 的字段
        'input[id*="user"]',            // ID 包含 user
        'input[id*="email"]',           // ID 包含 email
        'input[id*="login"]',           // ID 包含 login
        'input[id*="account"]',         // ID 包含 account
        'input[placeholder*="用户"]',
        'input[placeholder*="邮箱"]',
        'input[placeholder*="登录"]',
        'input[placeholder*="账号"]'
      ];
      
      // 查找密码字段（包括可能被加密的密码字段）
      const passwordSelectors = [
        'input[type="password"]',       // 标准密码字段
        'input[name="password"]',       // 名为 password 的字段
        'input[name*="pass"]',          // 包含 pass 的字段
        'input[name*="pwd"]'            // 包含 pwd 的字段
      ];
      
      const usernameFields = form.querySelectorAll(usernameSelectors.join(', '));
      const passwordFields = form.querySelectorAll(passwordSelectors.join(', '));
      
      console.log('BookmarkPwdHub Debug: 查找结果', {
        usernameFields: usernameFields.length,
        passwordFields: passwordFields.length,
        usernameElements: Array.from(usernameFields).map((f: any) => ({ name: f.name, type: f.type, value: f.value?.substring(0, 10) + '...' })),
        passwordElements: Array.from(passwordFields).map((f: any) => ({ name: f.name, type: f.type, value: f.value?.substring(0, 10) + '...' }))
      });
      
      if (usernameFields.length === 0 || passwordFields.length === 0) {
        console.log('BookmarkPwdHub Debug: 未找到必要的字段');
        return null;
      }
      
      const usernameField = usernameFields[0] as HTMLInputElement;
      const passwordField = passwordFields[0] as HTMLInputElement;
      
      const username = usernameField.value.trim();
      const password = passwordField.value.trim();
      
      console.log('BookmarkPwdHub Debug: 提取的值', {
        username,
        password: password.substring(0, 10) + '...',
        usernameFieldName: usernameField.name,
        passwordFieldName: passwordField.name
      });
      
      // 放宽限制，但要确保有有效内容
      if (!username || !password) {
        console.log('BookmarkPwdHub Debug: 用户名或密码为空');
        return null;
      }
      
      // 检查是否为加密密码（检测MD5、SHA256等常见的哈希格式）
      const isEncryptedPassword = password.length >= 32 && /^[a-f0-9]{32,}$/.test(password);
      
      console.log('BookmarkPwdHub Debug: 密码加密检测', {
        passwordLength: password.length,
        isEncryptedPassword,
        passwordPattern: /^[a-f0-9]{32,}$/.test(password)
      });
      
      // 为加密密码添加标记，方便识别和处理
      const finalPassword = isEncryptedPassword ? '[ENCRYPTED]' + password : password;
      
      // 对于加密密码，我们也尝试保存，但要标记为已加密
      const result = {
        username,
        password: finalPassword,
        website: window.location.origin
      };
      
      console.log('BookmarkPwdHub Debug: 最终提取结果', {
        ...result,
        password: result.password.substring(0, 20) + '...'
      });
      
      return result;
    }
    
    // 保存待处理的凭据到本地存储
    async function savePendingCredentials(credentials: {
      username: string;
      password: string;
      website: string;
    }) {
      try {
        const data = {
          credentials,
          timestamp: Date.now(),
          originalUrl: window.location.href
        };
        
        await browser.storage.local.set({
          [PENDING_CREDENTIALS_KEY]: data
        });
        
      } catch (error) {
        // Handle error silently
      }
    }
    
    // 检查并显示待处理的凭据
    async function checkAndShowPendingCredentials() {
      console.log('BookmarkPwdHub Debug: 开始检查待处理的凭据...');
      
      try {
        const data = await browser.storage.local.get([PENDING_CREDENTIALS_KEY]);
        const pendingData = data[PENDING_CREDENTIALS_KEY];
        
        console.log('BookmarkPwdHub Debug: 本地存储数据', { pendingData });
        
        if (!pendingData) {
          console.log('BookmarkPwdHub Debug: 没有待处理的凭据');
          return;
        }
        
        const { credentials, timestamp, originalUrl } = pendingData;
        const currentTime = Date.now();
        
        console.log('BookmarkPwdHub Debug: 凭据信息', {
          credentials: {
            ...credentials,
            password: credentials.password.substring(0, 20) + '...'
          },
          timestamp,
          originalUrl,
          currentTime,
          timeDiff: currentTime - timestamp
        });
        
        // 检查是否超时
        if (currentTime - timestamp > CREDENTIALS_TIMEOUT) {
          console.log('BookmarkPwdHub Debug: 凭据已超时，清除');
          await browser.storage.local.remove([PENDING_CREDENTIALS_KEY]);
          return;
        }
        
        // 检查是否在同一域名（防止跳转到不相关页面）
        try {
          const originalDomain = new URL(originalUrl).hostname;
          const currentDomain = window.location.hostname;
          
          console.log('BookmarkPwdHub Debug: 域名比较', {
            originalDomain,
            currentDomain,
            match: originalDomain === currentDomain
          });
          
          if (originalDomain !== currentDomain) {
            console.log('BookmarkPwdHub Debug: 域名不匹配，跳过');
            return;
          }
        } catch (error) {
          console.log('BookmarkPwdHub Debug: URL解析失败', error);
          // URL parsing failed, skip check
        }
        
        // 检查当前页面是否看起来像登录成功后的页面
        const loginSuccessIndicators = [
          '欢迎', '个人中心', '控制台', 'dashboard', 'welcome', 
          '退出', 'logout', '个人资料', 'profile', '设置', 'settings',
          '用户名', 'username', '我的账户', 'my account', '首页', 'home',
          '主页', 'main', 'index', '管理', 'admin', '系统', 'system'
        ];
        
        const pageText = document.body.textContent?.toLowerCase() || '';
        const hasLoginSuccessIndicator = loginSuccessIndicators.some(indicator => 
          pageText.includes(indicator.toLowerCase())
        );
        
        // 检查 URL 是否发生了变化（除了 hash）
        const urlChanged = originalUrl.split('#')[0] !== window.location.href.split('#')[0];
        
        // 对于您的网站，特别检查 URL 路径
        const isMainPage = window.location.pathname.includes('main') || 
                          window.location.pathname.includes('total_list');
        
        console.log('BookmarkPwdHub Debug: 页面检查结果', {
          hasLoginSuccessIndicator,
          urlChanged,
          isMainPage,
          currentUrl: window.location.href,
          currentPathname: window.location.pathname
        });
        
        // 为了调试，暂时放宽条件，只要有凭据就显示提示
        if (hasLoginSuccessIndicator || urlChanged || isMainPage || true) {
          console.log('BookmarkPwdHub Debug: *** 条件满足，准备显示保存提示 ***');
          
          // 显示保存提示
          showSavePrompt(credentials);
          
          // 清除已处理的凭据
          await browser.storage.local.remove([PENDING_CREDENTIALS_KEY]);
          console.log('BookmarkPwdHub Debug: 已清除待处理的凭据');
        } else {
          console.log('BookmarkPwdHub Debug: 条件不满足，不显示提示');
        }
        
      } catch (error) {
        console.log('BookmarkPwdHub Debug: 检查待处理凭据失败', error);
        // Handle error silently
      }
    }
    
    // 显示保存密码提示
    async function showSavePrompt(credentials: {
      username: string;
      password: string;
      website: string;
    }) {
      // 检查是否已经存在相同的密码
      try {
        // 临时调试信息
        console.log('BookmarkPwdHub Debug: 准备检查现有密码', {
          username: credentials.username,
          password: credentials.password.substring(0, 20) + '...',
          website: credentials.website
        });
        
        const response = await browser.runtime.sendMessage({
          action: 'checkExistingPassword',
          website: credentials.website,
          username: credentials.username,
          password: credentials.password // 添加密码用于比较
        });
        
        // 临时调试信息
        console.log('BookmarkPwdHub Debug: 检查结果', response);
        
        let promptMessage = '';
        let actionText = '';
        let isUpdate = false;
        
        if (response && response.exists) {
          // 检查密码是否真的发生了变更
          if (response.passwordChanged) {
            promptMessage = `检测到账户密码已变更`;
            actionText = '更新密码';
            isUpdate = true;
            console.log('BookmarkPwdHub Debug: 密码已变更，将显示更新提示');
          } else {
            // 密码相同，说明是使用已保存密码登录，不需要显示提示
            console.log('BookmarkPwdHub Debug: 密码相同，不显示提示');
            return;
          }
        } else {
          promptMessage = `检测到新的登录凭据`;
          actionText = '保存密码';
          isUpdate = false;
          console.log('BookmarkPwdHub Debug: 新用户，将显示保存提示');
        }
        
        // 移除旧的提示
        if (savePrompt) {
          savePrompt.remove();
          savePrompt = null;
        }
        
        // 创建保存提示
        savePrompt = document.createElement('div');
        savePrompt.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 10003;
          background: #28a745;
          color: white;
          padding: 16px 20px;
          border-radius: 8px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.3);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-size: 14px;
          max-width: 350px;
          animation: slideIn 0.3s ease;
        `;
        
        savePrompt.innerHTML = `
          <div style="display: flex; align-items: flex-start; gap: 12px;">
            <div style="width: 20px; height: 20px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #28a745; margin-top: 2px;">🔐</div>
            <div style="flex: 1;">
              <div style="font-weight: bold; margin-bottom: 8px;">BookmarkPwdHub</div>
              <div style="margin-bottom: 12px; font-size: 13px; line-height: 1.4;">
                ${promptMessage}<br>
                <strong>${credentials.username}</strong> @ ${new URL(credentials.website).hostname}
              </div>
              <div style="display: flex; gap: 8px;">
                <button id="savePassword" style="
                  background: white;
                  color: #28a745;
                  border: none;
                  padding: 8px 12px;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 12px;
                  font-weight: 500;
                  flex: 1;
                ">${actionText}</button>
                <button id="dismissSave" style="
                  background: transparent;
                  color: white;
                  border: 1px solid rgba(255,255,255,0.3);
                  padding: 8px 12px;
                  border-radius: 4px;
                  cursor: pointer;
                  font-size: 12px;
                  flex: 1;
                ">不保存</button>
              </div>
            </div>
            <button id="closeSave" style="
              background: none;
              border: none;
              color: white;
              cursor: pointer;
              font-size: 16px;
              width: 20px;
              height: 20px;
              display: flex;
              align-items: center;
              justify-content: center;
              opacity: 0.7;
            ">×</button>
          </div>
        `;
        
        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
          @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `;
        if (!document.head.querySelector('style[data-bookmarkpwdhub-animations]')) {
          style.setAttribute('data-bookmarkpwdhub-animations', 'true');
          document.head.appendChild(style);
        }
        
        document.body.appendChild(savePrompt);
        
        // 事件监听器
        const saveBtn = savePrompt.querySelector('#savePassword') as HTMLButtonElement;
        const dismissBtn = savePrompt.querySelector('#dismissSave') as HTMLButtonElement;
        const closeBtn = savePrompt.querySelector('#closeSave') as HTMLButtonElement;
        
        function cleanup() {
          if (savePrompt) {
            savePrompt.remove();
            savePrompt = null;
          }
        }
        
        saveBtn.addEventListener('click', async () => {
          try {
            saveBtn.textContent = '保存中...';
            saveBtn.disabled = true;
            
            const result = await browser.runtime.sendMessage({
              action: 'saveOrUpdatePassword',
              website: credentials.website,
              username: credentials.username,
              password: credentials.password,
              isUpdate: isUpdate
            });
            
            if (result && result.success) {
              showNotification(isUpdate ? '密码更新成功！' : '密码保存成功！', 'success');
            } else {
              showNotification(result?.error || '保存失败', 'error');
            }
          } catch (error) {
            console.error('保存密码失败:', error);
            showNotification('保存失败', 'error');
          } finally {
            cleanup();
          }
        });
        
        dismissBtn.addEventListener('click', cleanup);
        closeBtn.addEventListener('click', cleanup);
        
        // 15秒后自动隐藏
        setTimeout(() => {
          if (savePrompt) {
            cleanup();
          }
        }, 15000);
        
      } catch (error) {
        console.error('检查密码失败:', error);
      }
    }

    // 自动填充表单
    function autoFillForm(form: HTMLElement, entry: PasswordEntry, decryptedPassword: string) {
      const usernameFields = form.querySelectorAll('input[type="text"], input[type="email"], input[name*="user"], input[name*="email"], input[id*="user"], input[id*="email"]');
      const passwordFields = form.querySelectorAll('input[type="password"]');
      
      // 填充用户名
      if (usernameFields.length > 0 && entry.username) {
        const usernameInput = usernameFields[0] as HTMLInputElement;
        usernameInput.value = entry.username;
        usernameInput.dataset.autoFilled = 'true'; // 标记为自动填充
        usernameFields[0].dispatchEvent(new Event('input', { bubbles: true }));
        usernameFields[0].dispatchEvent(new Event('change', { bubbles: true }));
      }
      
      // 填充密码
      if (passwordFields.length > 0 && decryptedPassword) {
        const passwordInput = passwordFields[0] as HTMLInputElement;
        passwordInput.value = decryptedPassword;
        passwordInput.dataset.autoFilled = 'true'; // 标记为自动填充
        passwordFields[0].dispatchEvent(new Event('input', { bubbles: true }));
        passwordFields[0].dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    // 创建填充按钮
    function createFillButton(entries: PasswordEntry[]) {
      if (fillButton) {
        fillButton.remove();
      }

      fillButton = document.createElement('div');
      fillButton.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        background: #007bff;
        color: white;
        padding: 12px 16px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 14px;
        cursor: pointer;
        user-select: none;
        transition: all 0.2s ease;
        max-width: 300px;
      `;
      
      if (entries.length === 1) {
        fillButton.innerHTML = `
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 16px; height: 16px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #007bff;">🔑</div>
            <div>
              <div style="font-weight: bold; font-size: 13px;">BookmarkPwdHub</div>
              <div style="font-size: 12px; opacity: 0.9;">填充 ${entries[0].username}</div>
            </div>
          </div>
        `;
        
        fillButton.addEventListener('click', () => {
          requestFill(entries[0]);
        });
      } else {
        fillButton.innerHTML = `
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 16px; height: 16px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #007bff;">🔑</div>
            <div>
              <div style="font-weight: bold; font-size: 13px;">BookmarkPwdHub</div>
              <div style="font-size: 12px; opacity: 0.9;">${entries.length} 个账户可用</div>
            </div>
          </div>
        `;
        
        fillButton.addEventListener('click', () => {
          showPasswordMenu(entries);
        });
      }
      
      // 悬停效果
      fillButton.addEventListener('mouseenter', () => {
        fillButton!.style.transform = 'scale(1.05)';
        fillButton!.style.background = '#0056b3';
      });
      
      fillButton.addEventListener('mouseleave', () => {
        fillButton!.style.transform = 'scale(1)';
        fillButton!.style.background = '#007bff';
      });
      
      document.body.appendChild(fillButton);
      
      // 3秒后自动隐藏，鼠标悬停时保持显示
      let hideTimer = setTimeout(() => {
        if (fillButton && !fillButton.matches(':hover')) {
          fillButton.style.opacity = '0.3';
        }
      }, 3000);
      
      fillButton.addEventListener('mouseenter', () => {
        clearTimeout(hideTimer);
        fillButton!.style.opacity = '1';
      });
    }

    // 显示主密码输入对话框
    function showMasterPasswordDialog(entry: PasswordEntry): Promise<string | null> {
      return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          z-index: 10002;
          display: flex;
          align-items: center;
          justify-content: center;
        `;
        
        const dialog = document.createElement('div');
        dialog.style.cssText = `
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          max-width: 400px;
          width: 90%;
        `;
        
        dialog.innerHTML = `
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="font-size: 48px; margin-bottom: 12px;">🔐</div>
            <h3 style="margin: 0 0 8px 0; color: #333;">验证主密码</h3>
            <p style="margin: 0; color: #666; font-size: 14px;">主密码会话已过期，请输入主密码来继续填充</p>
          </div>
          
          <div style="margin-bottom: 20px;">
            <input type="password" id="masterPasswordInput" placeholder="输入主密码" 
                   style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; 
                          font-size: 16px; box-sizing: border-box; outline: none;" />
          </div>
          
          <div style="display: flex; gap: 12px;">
            <button id="cancelBtn" style="flex: 1; padding: 12px; border: 2px solid #ddd; 
                                          background: white; border-radius: 8px; cursor: pointer; 
                                          font-size: 14px; color: #666;">取消</button>
            <button id="confirmBtn" style="flex: 1; padding: 12px; border: none; 
                                           background: #007bff; color: white; border-radius: 8px; 
                                           cursor: pointer; font-size: 14px; font-weight: 500;">确认</button>
          </div>
        `;
        
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);
        
        const input = dialog.querySelector('#masterPasswordInput') as HTMLInputElement;
        const cancelBtn = dialog.querySelector('#cancelBtn') as HTMLButtonElement;
        const confirmBtn = dialog.querySelector('#confirmBtn') as HTMLButtonElement;
        
        input.focus();
        
        function cleanup() {
          document.body.removeChild(overlay);
        }
        
        function handleConfirm() {
          const password = input.value.trim();
          if (password) {
            cleanup();
            resolve(password);
          } else {
            input.style.borderColor = '#dc3545';
            input.placeholder = '请输入主密码';
          }
        }
        
        function handleCancel() {
          cleanup();
          resolve(null);
        }
        
        cancelBtn.addEventListener('click', handleCancel);
        confirmBtn.addEventListener('click', handleConfirm);
        
        input.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            handleConfirm();
          } else if (e.key === 'Escape') {
            handleCancel();
          }
        });
        
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) {
            handleCancel();
          }
        });
      });
    }
    function showPasswordMenu(entries: PasswordEntry[]) {
      const menu = document.createElement('div');
      menu.style.cssText = `
        position: fixed;
        top: 70px;
        right: 20px;
        z-index: 10001;
        background: white;
        border-radius: 8px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.3);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        min-width: 280px;
        max-height: 400px;
        overflow-y: auto;
      `;
      
      const header = document.createElement('div');
      header.style.cssText = `
        padding: 16px;
        border-bottom: 1px solid #eee;
        font-weight: bold;
        color: #333;
        font-size: 14px;
      `;
      header.textContent = '选择要填充的账户';
      menu.appendChild(header);
      
      entries.forEach(entry => {
        const item = document.createElement('div');
        item.style.cssText = `
          padding: 12px 16px;
          border-bottom: 1px solid #f0f0f0;
          cursor: pointer;
          transition: background 0.2s ease;
        `;
        
        item.innerHTML = `
          <div style="font-weight: 500; color: #333; margin-bottom: 4px;">${entry.username}</div>
          <div style="font-size: 12px; color: #666;">${entry.website}</div>
        `;
        
        item.addEventListener('mouseenter', () => {
          item.style.background = '#f8f9fa';
        });
        
        item.addEventListener('mouseleave', () => {
          item.style.background = 'white';
        });
        
        item.addEventListener('click', () => {
          requestFill(entry);
          menu.remove();
        });
        
        menu.appendChild(item);
      });
      
      document.body.appendChild(menu);
      
      // 点击外部关闭菜单
      const closeMenu = (e: Event) => {
        if (!menu.contains(e.target as Node)) {
          menu.remove();
          document.removeEventListener('click', closeMenu);
        }
      };
      
      setTimeout(() => {
        document.addEventListener('click', closeMenu);
      }, 100);
    }

    // 请求填充密码
    async function requestFill(entry: PasswordEntry) {
      try {
        // 发送消息到背景脚本请求解密和填充
        const response = await browser.runtime.sendMessage({
          action: 'requestFill',
          entry: entry
        });
        
        if (response && response.success && response.decryptedPassword) {
          // 成功获取解密密码，进行填充
          const loginForms = detectLoginForm();
          if (loginForms.length > 0) {
            autoFillForm(loginForms[0], entry, response.decryptedPassword);
            showNotification('密码填充成功！', 'success');
          } else {
            showNotification('未找到登录表单', 'error');
          }
        } else if (response && !response.success && response.error && response.error.includes('会话已过期')) {
          // 会话过期，显示主密码输入对话框
          const masterPassword = await showMasterPasswordDialog(entry);
          if (masterPassword) {
            // 用户输入了主密码，先验证并设置会话
            try {
              // 先验证主密码是否正确
              const verifyResponse = await browser.runtime.sendMessage({
                action: 'verifyAndSetMasterPassword',
                masterPassword: masterPassword
              });
              
              if (verifyResponse && verifyResponse.success) {
                // 验证成功，重新请求填充
                const fillResponse = await browser.runtime.sendMessage({
                  action: 'requestFill',
                  entry: entry
                });
                
                if (fillResponse && fillResponse.success && fillResponse.decryptedPassword) {
                  const loginForms = detectLoginForm();
                  if (loginForms.length > 0) {
                    autoFillForm(loginForms[0], entry, fillResponse.decryptedPassword);
                    showNotification('密码填充成功！', 'success');
                  } else {
                    showNotification('未找到登录表单', 'error');
                  }
                } else {
                  showNotification('填充失败', 'error');
                }
              } else {
                showNotification('主密码验证失败', 'error');
              }
            } catch (error) {
              showNotification('验证主密码失败', 'error');
            }
          }
        } else {
          showNotification(response?.error || '填充失败', 'error');
        }
      } catch (error) {
        showNotification('填充请求失败', 'error');
      }
    }

    // 显示通知
    function showNotification(message: string, type: 'success' | 'error') {
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10002;
        padding: 12px 20px;
        border-radius: 6px;
        color: white;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        background: ${type === 'success' ? '#28a745' : '#dc3545'};
        opacity: 0;
        transition: opacity 0.3s ease;
      `;
      
      notification.textContent = message;
      document.body.appendChild(notification);
      
      // 淡入动画
      setTimeout(() => {
        notification.style.opacity = '1';
      }, 10);
      
      // 3秒后淡出并移除
      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => {
          notification.remove();
        }, 300);
      }, 3000);
    }

    // 检查当前网站是否有匹配的密码
    async function checkForPasswords() {
      const currentDomain = window.location.hostname;
      
      try {
        const response = await browser.runtime.sendMessage({
          action: 'getPasswordsForDomain',
          domain: currentDomain
        });
        
        if (response && response.passwords && response.passwords.length > 0) {
          matchedPasswords = response.passwords;
          
          // 检测登录表单
          const loginForms = detectLoginForm();
          if (loginForms.length > 0) {
            createFillButton(matchedPasswords);
          }
        }
      } catch (error) {
        // Handle error silently
      }
    }

    // 监听来自背景脚本的消息
    browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "fillForm") {
        const loginForms = detectLoginForm();
        if (loginForms.length > 0 && request.entry) {
          autoFillForm(loginForms[0], request.entry, request.decryptedPassword);
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, message: "No login form found or no entry provided" });
        }
      }
      return true;
    });

    // 页面加载完成后检查密码
    
    // 立即检查待处理的凭据
    checkAndShowPendingCredentials();
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        checkForPasswords();
        setupFormListeners();
        // 再次检查是否有待处理的凭据
        setTimeout(() => checkAndShowPendingCredentials(), 500);
      });
    } else {
      checkForPasswords();
      setupFormListeners();
      // 再次检查是否有待处理的凭据
      setTimeout(() => checkAndShowPendingCredentials(), 500);
    }
    
    // 也在页面完全加载后再次检查（某些动态表单可能需要时间加载）
    window.addEventListener('load', () => {
      setTimeout(() => {
        checkForPasswords();
        setupFormListeners();
        // 再次检查待处理的凭据
        checkAndShowPendingCredentials();
      }, 1000);
    });
  },
});