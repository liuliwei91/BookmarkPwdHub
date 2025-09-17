import CryptoJS from 'crypto-js';

export class EncryptionUtil {
    // 固定密钥，用于简化加密/解密流程
    private static readonly FIXED_KEY = 'BookmarkPwdHub-Default-Key-2024';
    
    // 使用固定密钥加密数据
    static encrypt(data: string): string {
        try {
            const encrypted = CryptoJS.AES.encrypt(data, this.FIXED_KEY).toString();
            return encrypted;
        } catch (error) {
            throw new Error('Failed to encrypt data');
        }
    }

    // 使用固定密钥解密数据
    static decrypt(encryptedData: string): string {
        try {
            const decrypted = CryptoJS.AES.decrypt(encryptedData, this.FIXED_KEY).toString(CryptoJS.enc.Utf8);
            
            if (!decrypted) {
                throw new Error('Decryption resulted in empty string - possibly corrupted data');
            }
            
            return decrypted;
        } catch (error) {
            throw new Error('Failed to decrypt data: ' + (error instanceof Error ? error.message : 'Unknown decryption error'));
        }
    }

    // 加密单个密码条目（简化版）
    static encryptPassword(password: string): string {
        return this.encrypt(password);
    }

    // 解密单个密码条目（简化版）
    static decryptPassword(encryptedPassword: string): string {
        try {
            const decrypted = this.decrypt(encryptedPassword);
            
            return decrypted;
        } catch (error) {
            throw new Error('Failed to decrypt password: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    }

    // 保留兼容性方法（向后兼容旧版本的带主密码加密）
    static encryptPasswordWithKey(password: string, masterPassword: string): string {
        const salt = CryptoJS.lib.WordArray.random(128 / 8).toString();
        const key = this.generateKey(masterPassword, salt);
        const encrypted = CryptoJS.AES.encrypt(password, key).toString();
        return `${salt}:${encrypted}`;
    }

    static decryptPasswordWithKey(encryptedPassword: string, masterPassword: string): string {
        try {
            if (!encryptedPassword || !encryptedPassword.includes(':')) {
                // 尝试新格式解密
                return this.decryptPassword(encryptedPassword);
            }
            
            const [salt, encrypted] = encryptedPassword.split(':');
            const key = this.generateKey(masterPassword, salt);
            const decrypted = CryptoJS.AES.decrypt(encrypted, key).toString(CryptoJS.enc.Utf8);
            
            if (!decrypted) {
                throw new Error('Decryption failed');
            }
            
            return decrypted;
        } catch (error) {
            throw new Error('Failed to decrypt password: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    }

    // 生成密钥（用于向后兼容）
    private static generateKey(masterPassword: string, salt: string): string {
        return CryptoJS.PBKDF2(masterPassword, salt, { keySize: 256 / 32, iterations: 1000 }).toString();
    }
}