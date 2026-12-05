# 我的博客

基于 [Chirpy Starter](https://github.com/cotes2020/chirpy-starter)（Jekyll 7.6 主题）搭建的个人博客。

## 目录说明

```
.
├── _config.yml          ← 站点配置：标题、作者、语言、链接、评论
├── _posts/              ← 文章，文件名必须是 YYYY-MM-DD-标题.md
├── _tabs/               ← 导航页：关于 / 归档 / 分类 / 标签
├── _data/               ← 侧栏联系方式、分享按钮
├── assets/              ← 图片、自定义 CSS
├── index.html           ← 首页（layout: home，不要删）
├── Gemfile              ← 主题版本
└── .github/workflows/   ← push 后自动构建并部署到 Pages
```

其余目录（`_plugins`、`_includes`、`_layouts`、`_sass`）由主题 Gem 提供，仓库里看不到也不用管。

## 写一篇文章

在 `_posts/` 下新建 `2026-12-06-my-post.md`：

```yaml
---
title: 文章标题
date: 2026-12-06 10:00:00 +0800
categories: [技术, Jekyll]
tags: [jekyll, 建站]
---

正文从这里开始，正常写 Markdown。
```

提交后自动发布，访问 `/posts/my-post/`。

## 本地预览

**方式一：装 Ruby（最准确）**

```bash
bundle install
bundle exec jekyll serve
# 打开 http://127.0.0.1:4000
```

**方式二：不装 Ruby（约 1 秒出结果）**

```bash
cd tools/preview
npm install          # 首次需要
node build.mjs       # 生成到 ../../blog-preview
```

产物是静态 HTML，用浏览器直接打开 `blog-preview/index.html` 即可，或者起一个本地服务：

```bash
python -m http.server 5173 --bind 127.0.0.1 --directory ../../blog-preview
```

> 这是仿 Chirpy 外观的预览器，用于快速看排版和内容，不是真实构建产物。Liquid 标签、SEO、分页等只有真 Jekyll 才处理。

## 部署

完整步骤见 [DEPLOY.md](DEPLOY.md)。简述：

1. 推到 GitHub 仓库 `blog`
2. Cloudflare Pages 连接该仓库，构建命令 `bundle exec jekyll build`，输出目录 `_site`
3. 之后每次 `git push` 自动上线

## 需要改的占位符

| 位置 | 字段 |
|---|---|
| `_config.yml` | `url`、`github.username`、`social.name`、`social.email`、`social.links` |
| `_tabs/about.md` | GitHub 地址、邮箱 |
| `assets/` | 头像文件（`_config.yml` 的 `avatar` 指向它） |

## 常用调整

- **暗色/浅色**：`_config.yml` 的 `theme_mode` 留空即跟随系统，可强制 `light` 或 `dark`
- **每页文章数**：`paginate`
- **关闭评论**：`comments.provider` 留空
- **改端口**：`bundle exec jekyll serve --port 4001`
