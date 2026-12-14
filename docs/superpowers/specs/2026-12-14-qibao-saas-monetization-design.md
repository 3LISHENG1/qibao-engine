# 起爆引擎 SaaS · 变现核心 v1 设计文档

- 日期：2026-12-14
- 状态：待用户确认
- 范围：在现有零依赖 Node 服务上，加「账号 + 会员分级 + 用量额度 + 定价页 + 模拟支付」的完整订阅闭环。

## 1. 目标

把「起爆引擎」从演示站升级为一个**可运行的 SaaS 原型**：用户能注册登录、按免费/Pro 使用功能、看到额度限制、通过（模拟）支付升级为 Pro，站点据此展示付费墙。为将来接真支付、真 AI、真数据源、云托管预留清晰替换点。

## 2. 非目标（v1 明确不做，留接口后续替换）

- 真实扣款（不接真支付商；用模拟收银台）
- 真实大模型（AI 评论仍用模板，接 Claude API 留到下一块）
- 合规数据源（榜单仍内部抓取 sopilot.net，公开售卖前必须替换）
- 云服务器 / 域名 / 生产级数据库
- 插件端的账号授权（本期插件保持辅助模式不变，后续再加）

## 3. 数据来源结论

已确认 sopilot.net **无独立榜单 JSON API**：榜单数据由服务端渲染进页面（RSC），其 `/api/*` 仅用于登录/Stripe/AI/发布。故沿用 `lib/scrape.js`（解析 RSC），并封装为 `lib/datafeed.js`（导出 `getRank(board)`），作为**唯一可替换数据层**。将来接官方 X API 只改此文件。

## 4. 架构与模块

在现有零依赖 Node HTTP 服务（`server.js`，端口 4321）上加以下模块，全部零第三方依赖：

- `lib/db.js` — JSON 文件持久化（`data/db.json`）。提供 `readDb()` / `writeDb()`，缺失或损坏时初始化空库。结构：`{ users: [], orders: [] }`。
- `lib/auth.js` — 密码 `scrypt` 加盐哈希与校验；会话用 **HMAC-SHA256 签名 Cookie**（`qibao_session`，httpOnly、SameSite=Lax、Path=/）。提供 `register`、`login`、`logout`、`getSessionUser(req)`。
- `lib/plans.js` — 计划与额度常量：
  - `free`：每日 AI 评论 10 条；监控账号 1 个；导出 CSV 关闭。
  - `pro`：每日 AI 评论无限（用 `-1` 表示）；监控账号 20 个；导出 CSV 开启。
  - `PLANS` 展示信息（名称、价格、卖点），价格：Free ¥0，Pro ¥29/月（年付 ¥199 预留）。
- `lib/billing.js` — 模拟支付：`createOrder(user)`、`confirmOrder(orderId)`（幂等，重复确认不重复续期），升级 `plan='pro'`、`planExpiresAt=+30天`。
- `lib/entitle.js` — 额度/权益：`getTodayUsage(user)`、`canUse(user, feature)`、`consume(user, feature)`；超限返回 402 结构 `{ ok:false, code:'LIMIT', upgrade:true }`。用 `user.usage['YYYY-MM-DD']` 按天计数。
- `lib/datafeed.js` — 包裹 `lib/scrape.js`，导出 `getRank(board)`（含 60s 缓存），作为可替换数据层。

## 5. API 设计（挂到 server.js 分发）

- `POST /api/auth/register` `{email,password}` → 201 建号(free)+种 Cookie；邮箱重复 409；弱密码 400。
- `POST /api/auth/login` `{email,password}` → 200 + Cookie；失败 401。
- `POST /api/auth/logout` → 清 Cookie。
- `GET  /api/auth/me` → 200 `{user:{email,plan,planExpiresAt,usage,limits}}` 或 401。
- `GET  /api/billing/plans` → 计划列表。
- `POST /api/billing/checkout` `{plan:'pro',cycle:'month'}` → 建订单，返回 `{orderId, amount, checkoutUrl:'/checkout?order='+id}`。
- `POST /api/billing/confirm` `{orderId}` → 模拟支付成功，升级 Pro，返回最新 user。
- `POST /api/billing/cancel` → 降回 free（模拟取消，立即生效或到期生效，v1 立即生效）。
- `POST /api/ai/comment` `{text,tone}` → 先 `canUse`/`consume`（AI 评论额度），未超限返回生成结果（模板），超限 402 升级引导。**（本期生成用模板，接口形态即未来接真 AI 的位置）**

受保护接口统一：无有效会话 → 401 `{ok:false,code:'AUTH'}`。

## 6. 页面

- `/signup` 注册页（邮箱、密码、提交）
- `/login` 登录页
- `/pricing` 定价页：Free / Pro 对比表 + CTA（未登录跳登录；已登录跳 `/account`）
- `/account` 账户页：邮箱、当前计划、今日用量进度条、到期日、升级/取消按钮
- `/checkout?order=<id>` 模拟收银台：订单金额 + 「确认支付（模拟）」按钮
- 现有导航右上「登录」按钮 → `/login`；新增「定价」入口 → `/pricing`；登录后显示邮箱/账户入口。

页面复用现有 `site.css` / `site.js` 品牌（⚡ 起爆引擎 / 科技蓝 #2563eb）。新页面样式单独内联或加 `sass`? 用 `public/auth.css`。

## 7. 数据模型

```
User {
  id: string(uuid)
  email: string (唯一, 小写)
  passwordHash: string(hex)  salt: string(hex)
  createdAt: ISO
  plan: 'free' | 'pro'
  planExpiresAt: ISO | null
  usage: { 'YYYY-MM-DD': { aiComments: number } }
}
Order {
  id, uid, plan, cycle, amount, status:'pending'|'paid', createdAt, paidAt
}
```

## 8. 关键流程

1. **注册**：校验→建号(free)→种 Cookie→跳 `/account`。
2. **免费额度**：调 `/api/ai/comment` 累计 `aiComments`；到 10 条后再调返回 402，前端弹「升级 Pro」。
3. **升级**：`/pricing` → `/account` 或 `/checkout` → 「确认支付」→ `confirm` → plan=pro、+30 天 → 回 `/account` 显示已升级、额度无限。
4. **登出重登**：会话重建，plan 仍 pro。
5. **取消**：`/account` 点取消 → 回 free。

## 9. 边界与安全

- Cookie：HMAC 签名，篡改即失效（视为未登录）；httpOnly + SameSite=Lax。
- 密码 `scrypt` + 每用户随机盐；不存明文。
- 邮箱格式、密码长度(≥6)校验；邮箱唯一。
- 额度按自然日（服务器本地时区）计数。
- 模拟支付幂等：同一订单重复 `confirm` 只升级一次。
- 数据文件缺失/损坏：自动重建空库，不崩溃。
- 并发：单进程原型，写库用「读-改-写」即时落盘；不做多进程锁（记录为已知限制）。

## 10. 验收标准（手动走查）

注册 → 看到 free 额度 → 调 AI 评论到超限收到升级提示 → 走模拟支付升级 → 额度变无限 → 登出重登仍是 Pro → 取消回 Free。全部走通即 v1 完成。

## 11. 文件清单（新增/改动）

新增：`lib/db.js` `lib/auth.js` `lib/plans.js` `lib/billing.js` `lib/entitle.js` `lib/datafeed.js`、`public/auth.css`、页面 `public/signup.html` `login.html` `pricing.html` `account.html` `checkout.html`、`data/`（运行时生成，加入 .gitignore）。
改动：`server.js`（挂路由与页面映射）、`public/site.js`（导航登录/定价入口）、`.gitignore`（忽略 `data/`）。

## 12. 后续路线（不在本 spec 实现）

① 接真 AI（Claude API）② 换合规数据源（官方 X API，只改 `lib/datafeed.js`）③ 接真支付（Stripe/Paddle/Lemon Squeezy，替换 `lib/billing.js` 的模拟段）④ 云托管 + 域名 ⑤ 插件账号授权解锁 Pro 功能。
