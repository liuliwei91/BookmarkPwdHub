// src/utils/unlistedScriptManager.ts
export class UnlistedScriptManager {
  static async checkStatus(): Promise<string> {
    try {
      const response = await browser.runtime.sendMessage({
        action: 'checkUnlistedScript'
      });
      return response.status;
    } catch (error) {
      return 'Unlisted script not responding';
    }
  }
}