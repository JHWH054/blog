import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOG = path.resolve(__dirname, '../..');
const OUT = path.resolve(BLOG, '../blog-preview');

const md = new MarkdownIt({ html: true, linkify: true });

function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!mm) continue;
    let v = mm[2].trim();
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else {
      v = v.replace(/^["']|["']$/g, '');
    }
    data[mm[1]] = v;
  }
  return { data, body: m[2] };
}

function readConfig() {
  const raw = fs.readFileSync(path.join(BLOG, '_config.yml'), 'utf8');
  const lines = raw.split(/\r?\n/);

  const get = (key, fallback = '') => {
    const i = lines.findIndex(l => l.startsWith(key + ':'));
    if (i === -1) return fallback;
    let v = lines[i].slice(key.length + 1).trim();
    const isBlock = /^[>|][+-]?/.test(v);
    v = v.replace(/\s+#.*$/, '').trim();
    if (isBlock) {
      const parts = [];
      for (let j = i + 1; j < lines.length; j++) {
        if (!/^[ \t]+\S/.test(lines[j])) break;
        parts.push(lines[j].trim().replace(/\s+#.*$/, ''));
      }
      return parts.join(' ');
    }
    return v.replace(/^["']|["']$/g, '');
  };

  return {
    title: get('title', '我的博客'),
    tagline: get('tagline', ''),
    description: get('description', '一个个人博客'),
  };
}

function preprocess(src) {
  let s = src;
  s = s.replace(/^>\s?(.*)\r?\n\{:\s*\.prompt-(\w+)\s*\}\s*$/gm,
    (_, body, kind) => `<div class="prompt prompt-${kind}">${body}</div>`);
  s = s.replace(/\{:\s*\.[\w-]+(?:\s+[\w-]+)?\s*\}/g, '');
  return s;
}

function slugId(text) {
  return 'h-' + text.toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function renderMarkdown(src) {
  const toc = [];
  let html = md.render(preprocess(src));
  html = html.replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (_, tag, inner) => {
    const text = inner.replace(/<[^>]+>/g, '');
    const id = slugId(text);
    toc.push({ level: tag === 'h2' ? 2 : 3, text, id });
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });
  return { html, toc };
}

function plainText(src) {
  return preprocess(src)
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\|.*\|/g, '')
    .replace(/[#>*`\-[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readingTime(text) {
  const n = (text.match(/[\u4e00-\u9fa5]/g) || []).length + Math.floor((text.match(/[a-zA-Z]+/g) || []).length);
  return Math.max(1, Math.round(n / 400));
}

function parseDate(raw) {
  const d = new Date(raw.replace(' ', 'T'));
  return isNaN(d) ? new Date() : d;
}

function fmtDate(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const cfg = readConfig();

const posts = fs.readdirSync(path.join(BLOG, '_posts'))
  .filter(f => f.endsWith('.md'))
  .map(f => {
    const raw = fs.readFileSync(path.join(BLOG, '_posts', f), 'utf8');
    const { data, body } = parseFrontMatter(raw);
    const slug = f.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');
    const text = plainText(body);
    return {
      slug,
      file: f,
      title: data.title || slug,
      date: parseDate(data.date || f.slice(0, 10)),
      categories: Array.isArray(data.categories) ? data.categories : (data.categories ? [data.categories] : []),
      tags: Array.isArray(data.tags) ? data.tags : (data.tags ? [data.tags] : []),
      body,
      excerpt: text.slice(0, 110),
      minutes: readingTime(text),
    };
  })
  .sort((a, b) => b.date - a.date);

const tabs = fs.readdirSync(path.join(BLOG, '_tabs'))
  .filter(f => f.endsWith('.md'))
  .map(f => {
    const raw = fs.readFileSync(path.join(BLOG, '_tabs', f), 'utf8');
    const { data, body } = parseFrontMatter(raw);
    return { slug: f.replace(/\.md$/, ''), data, body };
  });

const NAV = [
  { slug: 'index', label: '首页', href: 'index.html', icon: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z' },
  { slug: 'archives', label: '归档', href: 'archives.html', icon: 'M4 4h16v4H4zM5 9h14v11H5zM9 13h6' },
  { slug: 'categories', label: '分类', href: 'categories.html', icon: 'M3 7h6l2 3h10v9H3z' },
  { slug: 'tags', label: '标签', href: 'tags.html', icon: 'M4 4h8l8 8-8 8-8-8zM8 8h.01' },
  { slug: 'about', label: '关于', href: 'about.html', icon: 'M12 8h.01M11 12h1v5h1' },
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function layout({ title, active, root, content, wide }) {
  const navHtml = NAV.map(n => `
        <li><a class="${active === n.slug ? 'active' : ''}" href="${root}${n.href}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${n.icon}"/></svg>
          <span>${n.label}</span>
        </a></li>`).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} | ${esc(cfg.title)}</title>
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
<aside id="sidebar">
  <div class="sidebar-top">
    <a class="site-title" href="${root}index.html">${esc(cfg.title)}</a>
    <p class="site-subtitle">${esc(cfg.tagline)}</p>
  </div>
  <nav>
    <ul>${navHtml}
    </ul>
  </nav>
  <button id="theme-toggle" type="button">切换深色</button>
</aside>
<main class="page ${wide ? 'wide' : ''}">
  <div class="content">
${content}
  </div>
  <footer>
    <p>© ${new Date().getFullYear()} ${esc(cfg.title)} · 由 Jekyll 与 Chirpy 驱动</p>
  </footer>
</main>
<script>
(function(){
  var KEY = 'preview-theme';
  var saved = localStorage.getItem(KEY);
  var root = document.documentElement;
  if (saved) root.setAttribute('data-theme', saved);
  else if (window.matchMedia('(prefers-color-scheme: dark)').matches) root.setAttribute('data-theme', 'dark');
  var btn = document.getElementById('theme-toggle');
  function sync(){
    btn.textContent = root.getAttribute('data-theme') === 'dark' ? '切换浅色' : '切换深色';
  }
  sync();
  btn.addEventListener('click', function(){
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem(KEY, next);
    sync();
  });
})();
</script>
</body>
</html>`;
}

function postCard(p, root) {
  const cats = p.categories.map(c => `<span class="chip">${esc(c)}</span>`).join('');
  return `
    <article class="post-item">
      <div class="post-meta">
        <time>${fmtDate(p.date)}</time>
        <span class="dot">·</span>
        <span>${p.minutes} 分钟</span>
      </div>
      <h2><a href="${root}posts/${p.slug}.html">${esc(p.title)}</a></h2>
      <p class="excerpt">${esc(p.excerpt)}…</p>
      <div class="post-foot">${cats}</div>
    </article>`;
}

function write(rel, html) {
  const full = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html, 'utf8');
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

write('index.html', layout({
  title: '首页', active: 'index', root: '',
  content: `
    <div class="home-head">
      <h1>最新文章</h1>
      <p>${esc(cfg.description)}</p>
    </div>
    <div class="post-list">${posts.map(p => postCard(p, '')).join('')}</div>
    ${posts.length === 0 ? '<p class="empty">还没有文章。在 <code>_posts/</code> 里加一个 Markdown 文件就会出现在这里。</p>' : ''}`,
}));

for (const p of posts) {
  const { html, toc } = renderMarkdown(p.body);
  const cats = p.categories.map(c => `<a class="chip" href="../categories.html">${esc(c)}</a>`).join('');
  const tags = p.tags.map(t => `<a class="chip soft" href="../tags.html">#${esc(t)}</a>`).join('');
  write(`posts/${p.slug}.html`, layout({
    title: p.title, active: '', root: '../', wide: true,
    content: `
    <nav class="breadcrumb"><a href="../index.html">首页</a><span>/</span><span>${esc(p.categories[0] || '文章')}</span></nav>
    <article class="post">
      <header>
        <h1>${esc(p.title)}</h1>
        <div class="post-meta">
          <time>${fmtDate(p.date)}</time>
          <span class="dot">·</span>
          <span>${p.minutes} 分钟读完</span>
        </div>
        <div class="post-foot">${cats}${tags}</div>
      </header>
      ${toc.length > 1 ? `<aside class="toc"><h4>目录</h4><ul>${toc.map(t => `<li class="lv${t.level}"><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></aside>` : ''}
      <div class="prose">${html}</div>
      <div class="post-nav"><a href="../index.html">← 返回首页</a></div>
    </article>`,
  }));
}

const byYear = {};
for (const p of posts) {
  const y = p.date.getFullYear();
  (byYear[y] = byYear[y] || []).push(p);
}
write('archives.html', layout({
  title: '归档', active: 'archives', root: '',
  content: `
    <h1 class="page-title">归档</h1>
    <p class="page-desc">共 ${posts.length} 篇文章</p>
    ${Object.keys(byYear).sort((a, b) => b - a).map(y => `
      <h2 class="year">${y}</h2>
      <ul class="archive-list">
        ${byYear[y].map(p => `<li><time>${fmtDate(p.date).slice(5)}</time><a href="posts/${p.slug}.html">${esc(p.title)}</a></li>`).join('')}
      </ul>`).join('')}`,
}));

function groupBy(key) {
  const map = new Map();
  for (const p of posts) for (const v of p[key] || []) {
    if (!map.has(v)) map.set(v, []);
    map.get(v).push(p);
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
}

const cats = groupBy('categories');
write('categories.html', layout({
  title: '分类', active: 'categories', root: '',
  content: `
    <h1 class="page-title">分类</h1>
    <p class="page-desc">${cats.length} 个分类</p>
    <div class="cloud">${cats.map(([c, ps]) => `<a class="chip big" href="#">${esc(c)}<em>${ps.length}</em></a>`).join('')}</div>
    ${cats.map(([c, ps]) => `
      <h2 class="year">${esc(c)}</h2>
      <ul class="archive-list">${ps.map(p => `<li><time>${fmtDate(p.date).slice(5)}</time><a href="posts/${p.slug}.html">${esc(p.title)}</a></li>`).join('')}</ul>`).join('')}`,
}));

const tags = groupBy('tags');
write('tags.html', layout({
  title: '标签', active: 'tags', root: '',
  content: `
    <h1 class="page-title">标签</h1>
    <p class="page-desc">${tags.length} 个标签</p>
    <div class="cloud">${tags.map(([t, ps]) => `<a class="chip soft big" href="#">#${esc(t)}<em>${ps.length}</em></a>`).join('')}</div>
    ${tags.map(([t, ps]) => `
      <h2 class="year">#${esc(t)}</h2>
      <ul class="archive-list">${ps.map(p => `<li><time>${fmtDate(p.date).slice(5)}</time><a href="posts/${p.slug}.html">${esc(p.title)}</a></li>`).join('')}</ul>`).join('')}`,
}));

for (const t of tabs) {
  if (t.slug === 'archives' || t.slug === 'categories' || t.slug === 'tags') continue;
  const { html } = renderMarkdown(t.body);
  const heading = html.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/);
  const label = heading ? heading[1].replace(/<[^>]+>/g, '') : (t.data.title || t.slug);
  write(`${t.slug}.html`, layout({
    title: label, active: t.slug, root: '', wide: true,
    content: `<h1 class="page-title">${esc(label)}</h1><div class="prose">${html}</div>`,
  }));
}

fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(OUT, 'style.css'));

console.log(`已生成 ${posts.length} 篇文章 → ${OUT}`);
