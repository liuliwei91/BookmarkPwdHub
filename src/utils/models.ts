export class BookmarkInfo {
    id?: string | undefined = "";
    parentId?: string | undefined;
    index?: number | undefined;
    url?: string | undefined;
    title: string = "";
    dateAdded?: number | undefined;
    dateGroupModified?: number | undefined;
    unmodifiable?: "managed" | undefined;
    type?: "bookmark" | "folder" | "separator" | undefined;
    children?: BookmarkInfo[] | undefined;
    public constructor(title: string, url?: string, children?: BookmarkInfo[]) {
        this.title = title;
        this.url = url;
        this.children = children;
    }
}

export class PasswordEntry {
    id: string = "";
    website: string = "";        // 网站URL
    username: string = "";       // 用户名
    password: string = "";       // 加密后的密码
    title: string = "";          // 条目标题
    notes: string = "";          // 备注
    dateCreated: number = Date.now();  // 创建时间
    dateModified: number = Date.now(); // 修改时间
    
    public constructor(website: string, username: string, password: string, title?: string) {
        this.website = website;
        this.username = username;
        this.password = password; // 注意：这里应该是加密后的密码
        this.title = title || website;
        this.id = this.generateId();
    }
    
    private generateId(): string {
        return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    }
}

export class SyncDataInfo {
    browser: string = "chrome";
    version: string = "1.0.0";
    createDate: number = Date.now();
    bookmarks: BookmarkInfo[] | undefined = [];
    passwords: PasswordEntry[] | undefined = []; // 添加密码数据
}

export enum BrowserType { FIREFOX, CHROME, EDGE }
export enum OperType { NONE, SYNC, CHANGE, CREATE, MOVE, REMOVE }
export enum RootBookmarksType { MenuFolder = "MenuFolder", ToolbarFolder = "ToolbarFolder", UnfiledFolder = "UnfiledFolder", MobileFolder = "MobileFolder" }
export const rootBookmarks: BookmarkInfo[] = [
    {
        "id": "menu________",//书签菜单
        "parentId": "0",
        "title": RootBookmarksType.MenuFolder,
        children: []
    }, {
        "id": "toolbar_____",//书签工具栏
        "parentId": "0",
        "title": RootBookmarksType.ToolbarFolder,
        children: []
    }, {
        "id": "unfiled_____",//其它书签
        "parentId": "0",
        "title": RootBookmarksType.UnfiledFolder,
        children: []
    }, {
        "id": "mobile______",//移动设备书签
        "parentId": "0",
        "title": RootBookmarksType.MobileFolder,
        children: []
    }];



