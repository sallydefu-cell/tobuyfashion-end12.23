# TobuyFashion — Site Guide (Architecture · Products Data · CMS)

**Brand:** TobuyFashion · **Domain:** tobuyfashion.com
**Business:** Wholesale fashion accessories + sourcing service for overseas small buyers. Inquiry-only website — **no cart, no checkout, no payment**.

**Design tokens:** warm cream background `#fdfaf3` (米白) · deep bronze-gold headings/nav `#6e501a` · champagne gold accent & pill buttons (`#c9a35b` decorative / `#8a6420` button bg with white text, hover `#6e501a`) · warm dark body text `#544838` · warm light borders `#e7dcc4` · warm light-gray image placeholders `#d9d2c3` (rounded, no text) · deep bronze bands/footer `#503916` with gold baseline strip. All values live in the `:root` block of `assets/css/style.css`.

**CMS content model:** all page copy lives in `/content/*.json` (home / products / service / about / contact), edited in Decap CMS; the front-end fills every `[data-cms="key"]` element at runtime. The 36 product slots live in `products.json` (fields: name, description, image) — uploading a Product Image in the CMS fills the matching gray placeholder automatically. The Home hero right-side image binds `hero_image` in `content/home.json`. The Contact Information card (company / address / WhatsApp / email) binds `content/contact.json`.

---

## 1 — Site Information Architecture

| Page | File | Primary intent | Key internal links |
|---|---|---|---|
| Home | `index.html` | Brand + category discovery, terms overview | → Products, Service, Contact |
| Products | `products.html` | Category browse + filter (40 slots, 6×6) | → Contact |
| About Us | `about.html` | Trust, who we serve | → Service, Contact |
| Service | `service.html` | Wholesale terms + sourcing process | → Products, Contact |
| Contact Us | `contact.html` | Contact info card + inquiry form (honeypot) | ← all pages |

Header/footer navigation links every page to every other page. Category links point to `products.html?category=<name>` and deep-link into the filtered grid.

### Product catalog structure

- Product data lives in **`products.json`** (site root), exactly **40 items = 5 categories × 8** (Earrings removed, Jewelry Sets renamed Others), fields: `name`, `description`, `image`.
- Category names (plural only): **Bracelets, Necklaces, Rings, Hair Accessories, Others**.
- `image` starts empty → the site shows a gray rounded placeholder; after an image is uploaded via the CMS, the path fills in and the card shows the image.
- The JSON is wrapped as `{"products":[ … ]}` because Decap CMS file collections require an object at the root. The front-end reads both shapes (bare array or `{"products": …}`).
- Products page renders the cards from `products.json` with vanilla JS (no jQuery, no framework). Card content: gray placeholder / image on top, one centered category-name line below. Nothing else.
- Grid: 4 columns desktop / 3 tablet / 2 mobile.

---

## 2 — Keyword Map (long-tail, small-buyer focused)

| Page | Target long-tail phrases (woven into H1–H3, FAQ, alt text) |
|---|---|
| Home | fashion accessories wholesale, wholesale fashion jewelry supplier, accessories supplier for boutiques, small order jewelry wholesale, low MOQ fashion accessories, jewelry wholesale for small businesses, sourcing service fashion accessories |
| Products | gold plated brass jewelry wholesale, 14k/16k/18k gold plated wholesale jewelry, wholesale bracelets / earrings / necklaces / rings / hair accessories / jewelry sets, mixed order jewelry wholesale |
| About | reliable fashion accessories supplier, accessories supplier for US boutiques, Nordic wholesale jewelry supplier, TikTok shop jewelry supplier |
| Service | jewelry sourcing service, custom packaging jewelry wholesale, custom logo jewelry wholesale, sample order jewelry wholesale, fast lead time jewelry supplier |
| Contact | request jewelry wholesale quote, jewelry sample request, sourcing request from reference pictures |

**GEO buyer questions** (FAQ blocks answer these with fixed facts): MOQ one dozen per style · mix orders allowed · samples refundable on bulk order · lead time 7–15 working days · 14K/16K/18K gold plated brass · custom logo/packaging/design · worldwide shipping buyer pays freight · sourcing from reference pictures, specs, target price.

Structured data: Organization, WebSite, BreadcrumbList, FAQPage (Products, Service), Service, ContactPage/AboutPage, ItemList of 36 Products (`assets/js/products-schema.json`). No prices are published, so no `offers` are claimed.

---

## 3 — CMS Guide (Decap CMS)

### Folder structure

```
tobuyfashion-site/
├── index.html / products.html / about.html / service.html / contact.html
├── products.json              # 40 items, fields: name / description / image
├── content/
│   ├── home.json              # Home copy + hero_image (CMS-edited)
│   ├── products.json          # Products page title / intro
│   ├── service.json           # Service page copy
│   ├── about.json             # About page copy
│   └── contact.json           # Contact copy + company/address/WhatsApp/email
├── assets/
│   ├── css/style.css          # ALL design tokens in :root variables
│   ├── js/main.js             # CMS loader, product render+filter, form logic
│   ├── js/products-schema.json
│   └── uploads/               # CMS media target (R2-migration-ready path)
├── admin/
│   ├── index.html             # Decap CMS app (host-agnostic)
│   └── config.yml             # GitHub backend + 6 content collections
├── _headers / _redirects      # Cloudflare Pages config
├── robots.txt / sitemap.xml
└── docs/site-guide.md         # this file
```

### How the CMS works here

- **Admin URL:** `https://tobuyfashion.com/admin/` → loads Decap CMS from CDN, reads `admin/config.yml`.
- **Backend:** GitHub (`your-github-username/tobuyfashion-site`, branch `main`) — works on any static host; no Netlify-specific services required. Fill in your repo and set up the OAuth app per the comments at the top of `config.yml`.
- **Editable content:** all page copy lives in `content/*.json`; the front-end fills every `[data-cms="key"]` element at runtime. The 36 product slots in `products.json` expose **Product Name**, **Description** and **Product Image** — uploading a Product Image fills the matching gray placeholder automatically. Adding/deleting product items is disabled so the grid always shows exactly 40 cards. The Home hero right-side image binds `hero_image` in `content/home.json`; the Contact Information card (company / address / WhatsApp / email) binds `content/contact.json`.
- **CMS edits content only.** Layout, grid (4/3/2 columns), section order and styling are fixed in the front-end code.
- **Media:** uploads save to `assets/uploads`. To migrate to Cloudflare R2 later, point `public_folder` at your R2 public domain (or swap in an external media library). Nothing is locked to a host-specific asset store.

### Deploying to Cloudflare Pages — IMPORTANT (部署模式说明)

> **这套 Decap CMS 方案是基于 Cloudflare Pages 绑定 GitHub 仓库的模式开发的。**
>
> - **直接上传 ZIP（Direct Upload）**：仅适合临时预览页面样式、询盘表单和 `/admin` 面板界面。用这种方式部署时，CMS 的登录和编辑界面可以打开，但后台保存修改只会提交到 GitHub 仓库，**Cloudflare Pages 不会自动更新网站**（因为 ZIP 上传的项目与仓库没有关联）。
> - **要实现在后台编辑后自动部署更新**：必须把 Cloudflare Pages 项目**关联对应的 GitHub 仓库**（Build command 留空，Output directory 填 `/`）。此后 CMS 每次保存 → 自动提交 GitHub → Cloudflare Pages 自动构建并发布。
>
> **推荐流程：**
> 1. 把本文件夹推送到 GitHub 仓库；
> 2. 把 `admin/config.yml` 里的 `repo` 改成你的 `用户名/仓库名`；
> 3. Cloudflare Pages → *Connect to Git* → 选择该仓库（main 分支，无构建命令，输出目录 `/`）；
> 4. 首次部署后，用自动分配的 **pages.dev 预览域名**测试：`/admin` 登录 → 改一处文字 → 上传一张产品图 → 确认预览域名上改动生效；
> 5. 全部正常后，再在 Pages 里绑定自定义域名 `tobuyfashion.com`。

**临时预览（无 GitHub）也可行：** zip 直接上传后，网站本身（页面、表单、占位图）完全可用，只是 CMS 保存不会触发自动部署——仅用于看样式，不要用于正式运营。

### After go-live checklist

1. Replace `inquiry@tobuyfashion.com` if you use a different sales inbox (appears in `contact.html` form action, `main.js` fallback message, and all pages), then send a test inquiry — FormSubmit requires one-time email activation on first submission.
2. Upload the 36 product images via the CMS (gray placeholders show until then), and fill in the company address / WhatsApp in the Contact collection.
3. Submit `https://tobuyfashion.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
