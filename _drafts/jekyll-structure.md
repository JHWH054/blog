---
title: 看懂 Jekyll 的目录结构
date: 2026-12-05 12:00:00 +0800
categories: [技术, Jekyll]
tags: [jekyll, 建站, 教程]
---

Jekyll 的目录看起来文件不少，其实真正需要你动手的只有四个地方。其余的要么是配置，要么是主题自带的，别去改。

## 必须认识的目录

| 路径 | 作用 | 你会碰吗 |
|:--|:--|:--|
| `_config.yml` | 站点全局配置：标题、作者、语言、链接 | 一次，之后很少动 |
| `_posts/` | 所有文章，Markdown 文件 | **天天碰** |
| `_tabs/` | 顶部导航页：关于、归档、分类、标签 | 偶尔 |
| `assets/` | 图片、自定义 CSS | 发图时碰 |

## 不用碰的

`_plugins`、`_includes`、`_layouts`、`_sass` 这些是主题的内部实现。Chirpy 通过 Gem 引入，不在你的仓库里，所以你在本地根本看不到它们 —— 这正是主题化 Jekyll 的好处：想升级主题，改一下 `Gemfile` 里的版本号就行。

> 如果你在某个教程里看到「修改 `_layouts/post.html`」，那多半是旧版教程，或者对方是把主题源码整个拷进项目的。现在不用这么干。
{: .prompt-warning }

## 一篇文章长什么样

文件头部那段被 `---` 包起来的部分叫 front matter，用 YAML 写：

```yaml
---
title: 文章标题
date: 2026-12-05 12:00:00 +0800
categories: [技术, Jekyll]
tags: [jekyll, 建站]
---
```

- `title` 决定浏览器标签页和列表里显示什么
- `date` 决定排序，**写错日期文章会跑到奇怪的位置**
- `categories` 会长成两级，即上面的 `技术/Jekyll`
- `tags` 是平的，用来做交叉索引

正文从第二个 `---` 之后开始，正常写 Markdown 就好。

## 本地预览

装了 Ruby 的话：

```bash
bundle install
bundle exec jekyll serve
```

打开 `http://127.0.0.1:4000`，改文件会自动刷新。

没装 Ruby 也没关系，直接 push 到 GitHub，Actions 会在云端构建，两三分钟后线上就能看到。慢一点，但不需要配环境。

## 小结

记住一句话就够了：**文章进 `_posts`，配置进 `_config.yml`，其余别动。**
