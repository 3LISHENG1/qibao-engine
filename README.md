# 起爆引擎 QIBAO · X 起爆榜（演示项目）

一个可运行在本机的 **X（Twitter）起爆榜** 网站 + 配套浏览器扩展（MV3）。
榜单数据实时抓取，插件为 **辅助/副驾** 模式：只做「生成 + 预填 + 复制」AI 评论，**不自动发送**，最终由你手动确认。

> 本项目为技术演示，品牌「起爆引擎 / QIBAO」为自定名，与任何第三方无关联。请仅用于自己的账号并遵守 X 平台规则。

---

## 目录结构

```
sopilot-clone/
├── server.js                 # 零依赖 Node 服务器（端口 4321）
├── lib/scrape.js             # 服务端实时抓取榜单（解析 Next.js RSC）
├── public/                   # 站点静态文件（主页 / 起爆榜 / 安装页 …）
│   ├── index.html / home.html / rank.html
│   ├── install.html          # 插件安装指引（/install）
│   └── qibao-extension.zip   # 打包好的插件（本站下载）
├── extension/                # 插件源码（MV3）
│   ├── manifest.json
│   ├── background.js         # 本地接口优先 → GitHub 快照回退
│   ├── popup.html/js         # 弹窗：榜单 / 筛选 / 排期队列
│   ├── content.js            # x.com 页面浮窗 + 预填评论
│   └── icons/
├── scripts/snapshot.js       # 生成 docs/snapshot.json（供 CI 定时跑）
├── docs/                     # GitHub Pages 根目录（snapshot.json + 下载页 + zip）
└── .github/workflows/snapshot.yml  # 定时抓取 → 提交快照
```

---

## 本机运行（开发者）

```bash
node server.js          # 启动 http://127.0.0.1:4321
# 打开 http://127.0.0.1:4321/rank  查看起爆榜
```

插件在本机安装后默认读取 `http://127.0.0.1:4321/api/rank?board=all`，所以需要本地服务在跑。

---

## 让「别人也能用」的插件：GitHub Actions 快照 + Pages

插件的取数逻辑是 **本地接口优先**，本地没有时回退到 `extension/background.js` 顶部的 `SNAPSHOT_URL`。
把快照发布到 GitHub Pages，别人下载插件后就能直接看到榜单，**不需要跑本机服务**。

### 一次性部署步骤

1. **创建仓库**：在 GitHub 新建一个仓库（Public），把本项目推上去：
   ```bash
   cd sopilot-clone
   git init
   git add .
   git commit -m "init: 起爆引擎"
   git branch -M main
   git remote add origin https://github.com/3lisheng1/qibao-engine.git
   git push -u origin main
   ```
   > ⚠️ 用你自己的 GitHub 账号与凭据推送（本项目不会、也不应替你推送）。

2. **开启 Pages**：仓库 `Settings → Pages → Build and deployment`
   - Source 选 **Deploy from a branch**
   - Branch 选 **main**，目录选 **/docs**
   - 保存后，站点地址形如：`https://3lisheng1.github.io/qibao-engine/`
   - 快照地址即：`https://3lisheng1.github.io/qibao-engine/snapshot.json`

3. **填入 SNAPSHOT_URL**：编辑 `extension/background.js` 第 9 行：
   ```js
   const SNAPSHOT_URL = 'https://3lisheng1.github.io/qibao-engine/snapshot.json';
   ```
   保存后重新加载插件（或在 `extension/` 里重新打包）。仓库里的 `docs/qibao-extension.zip` 与本站下载包也应同步更新。

4. **开启 Actions**：仓库 `Actions` 页签允许 workflow 运行。
   - `.github/workflows/snapshot.yml` 默认 **每 20 分钟** 抓取一次并提交 `docs/snapshot.json`。
   - 也可在 Actions 页面手动 `Run workflow` 立即生成一份。
   - 首次可先本地跑 `node scripts/snapshot.js` 生成一份 `docs/snapshot.json` 再推送。

5. 之后别人访问 `https://3lisheng1.github.io/qibao-engine/` 即可下载插件；
   安装后即使不跑本地服务，也会自动读 Pages 上的快照。

### 注意事项
- GitHub 定时任务若仓库连续 **60 天无提交** 可能被自动停用，重新手动运行即可。
- 抓取依赖 `lib/scrape.js` 里的上游站点；若上游改版或网络受限，快照会保留上一份有效数据（脚本抓空时不覆盖）。
- Pages 只托管静态文件，**不能**运行 `server.js`；远程取数一律走生成的 `snapshot.json`。

---

## 插件安装（Edge / Chrome）

1. 下载 `qibao-extension.zip` 并解压，得到 `extension/` 文件夹（含 `manifest.json`）。
2. 打开 `edge://extensions` 或 `chrome://extensions`，开启「开发人员模式」。
3. 点「加载解压缩的扩展」，选择该 `extension/` 文件夹。
4. 浏览器右上角出现蓝色闪电 ⚡ 图标即安装成功。

在 `x.com` 页面点右下角「⚡起爆」浮窗即可使用。

---

## 免责声明

插件为辅助模式，不会自动发送任何内容；批量自动点赞/转发/评论违反 X 平台规则且可能封号，本项目不提供全自动群发功能。请仅用于你自己的账号并遵守平台条款。

## License

MIT © 2026 起爆引擎 (QIBAO) 演示项目
