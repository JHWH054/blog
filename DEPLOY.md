# 部署清单

目标：GitHub 存代码，Cloudflare Pages 自动构建并托管。

---

## 一次性准备（只做一遍）

### 1. 配 Git 身份

```bash
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
```

### 2. 在 GitHub 建一个空仓库

打开 https://github.com/new

- Repository name：`blog`
- 可见性：Public（免费额度更宽松，也没人会在意）
- **不要**勾选 Add a README / .gitignore / license

建完复制仓库地址，形如 `https://github.com/你的用户名/blog.git`。

### 3. 推送本地代码

```bash
cd "D:/workbuddy work/spaces/2026_11_26_14-37-35/blog"

git remote add origin https://github.com/你的用户名/blog.git
git add -A
git commit -m "初始化博客"
git push -u origin main
```

> 仓库里现在的 `upstream` 指向模板作者的项目，只是留作参考，不影响推送。

---

## 连接 Cloudflare Pages

1. 后台 → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**
2. 授权 GitHub，选刚建的 `blog` 仓库
3. 构建设置按下表填：

| 选项 | 值 |
|---|---|
| Project name | `jh-page`（决定默认域名） |
| Production branch | `main` |
| Framework preset | `Jekyll` |
| Build command | `bundle exec jekyll build` |
| Build output directory | `_site` |

4. 环境变量（Advanced → Environment variables）：

| 变量 | 值 | 说明 |
|---|---|---|
| `JEKYLL_ENV` | `production` | 开启压缩、PWA 等生产特性 |
| `RUBY_VERSION` | `3.3.4` | 可选；默认 3.4.4 报 gem 缺失时再改 |

5. 点 **Save and Deploy**，等 2 分钟左右。

成功后拿到 `https://jh-page.pages.dev`。

---

## 部署成功后必做的一件事

把 `_config.yml` 里的 `url` 填成真实地址，末尾不要斜杠：

```yaml
url: "https://jh-page.pages.dev"
```

改了要再 push 一次才会生效。不填的话，RSS、sitemap 和分享卡片里的链接会指向空地址。

---

## 绑定自己的域名（可选）

Pages 项目 → **Custom domains** → **Set up a domain**

- 域名在 Cloudflare 托管：自动加 CNAME 和证书，几分钟生效
- 域名在别处：去域名商加一条 CNAME 指向 `jh-page.pages.dev`

绑定后把 `_config.yml` 的 `url` 改成新域名，再 push。

---

## 日常更新

写完文章，两条命令：

```bash
cd "D:/workbuddy work/spaces/2026_11_26_14-37-35/blog"
git add -A
git commit -m "新增：文章标题"
git push
```

Cloudflare 收到 push 自动重建，一分钟左右上线。构建过程在项目的 **Deployments** 页看，成功失败都有日志。

---

## 出问题先看这几处

| 现象 | 原因 |
|---|---|
| 页面没有样式，纯 HTML | `_config.yml` 的 `url` 填错，或 `baseurl` 被填了值（应留空） |
| 构建报 `cannot load such file -- base64` | Ruby 3.4 移除了默认 gem，把 `RUBY_VERSION` 改成 `3.3.4` |
| 构建报 `Could not find gem` | `Gemfile` 没提交，或依赖版本写错 |
| 新文章不显示 | 文件名不是 `YYYY-MM-DD-标题.md`，或日期在未来 |
| 文章显示但没样式 | 构建输出目录填成了 `/` 而不是 `_site` |
| 推送失败 403 | GitHub 凭据过期，重新 `git push` 会提示登录 |

---

## 本地预览（不装 Ruby 也能用）

```bash
cd blog/tools/preview
node build.mjs
python -m http.server 5173 --bind 127.0.0.1 --directory ../../blog-preview
```

浏览 `http://127.0.0.1:5173`。这是仿制预览，用于看排版，不是最终产物。

真要用 Jekyll 本地构建（装 Ruby 之后）：

```bash
bundle install
bundle exec jekyll serve
```
