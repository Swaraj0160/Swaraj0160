import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github-data.json');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const OUT_HTML = path.join(ROOT, 'profile', 'preview', 'index.html');

async function main() {
  const data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const repoMap = new Map(data.publicRepositories.map((r) => [r.name, r]));

  const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.username} (${config.name}) — GitHub Profile Preview</title>
  <style>
    :root {
      --bg: #0D1117;
      --header-bg: #010409;
      --surface: #16191F;
      --elevated: #1D2027;
      --border: #30363D;
      --text: #F0F3F6;
      --muted: #9DA7B3;
      --accent: #FF8A24;
      --accent-soft: rgba(255, 138, 36, 0.14);
      --btn-bg: #21262D;
      --btn-border: #363B42;
    }
    html[data-theme="light"] {
      --bg: #FFFFFF;
      --header-bg: #F6F8FA;
      --surface: #FAF5EB;
      --elevated: #FFFDF8;
      --border: #E8D8C5;
      --text: #262626;
      --muted: #5C5248;
      --accent: #D96B19;
      --accent-soft: rgba(217, 107, 25, 0.12);
      --btn-bg: #F6F1E7;
      --btn-border: #DFCBB2;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    /* Simulated Preview Toolbar */
    .preview-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 20px;
      background: var(--elevated);
      border-bottom: 1px solid var(--border);
      font-size: 12px;
    }
    .preview-controls .group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .ctrl-btn {
      background: var(--btn-bg);
      color: var(--text);
      border: 1px solid var(--btn-border);
      padding: 5px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .ctrl-btn.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
    }

    /* Native GitHub Header & Tabs */
    .gh-topbar {
      background: var(--header-bg);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px 0;
    }
    .gh-toprow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .gh-brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; }
    .gh-tabs {
      display: flex;
      gap: 18px;
      font-size: 13px;
      color: var(--muted);
      overflow-x: auto;
    }
    .gh-tab {
      padding: 8px 4px 10px;
      border-bottom: 2px solid transparent;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .gh-tab.active {
      color: var(--text);
      font-weight: 600;
      border-bottom-color: var(--accent);
    }
    .gh-count {
      background: var(--btn-bg);
      color: var(--muted);
      border-radius: 10px;
      padding: 1px 7px;
      font-size: 11px;
    }

    /* Native 2-Column GitHub Profile Layout */
    .gh-shell {
      max-width: 1248px;
      margin: 24px auto 48px;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 280px minmax(0, 1fr);
      gap: 28px;
      align-items: start;
    }
    .sidebar { position: relative; }
    .avatar-wrap {
      width: 260px;
      height: 260px;
      border-radius: 50%;
      overflow: hidden;
      border: 2px solid var(--border);
      background: #0D1117;
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
    }
    .avatar-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .profile-names { margin-top: 16px; }
    .profile-names h1 { margin: 0; font-size: 24px; line-height: 1.25; }
    .profile-names .handle { color: var(--muted); font-size: 18px; font-weight: 300; }
    .profile-bio { margin: 12px 0; font-size: 14px; color: var(--text); }
    .edit-btn {
      width: 100%;
      padding: 6px 12px;
      background: var(--btn-bg);
      border: 1px solid var(--btn-border);
      color: var(--text);
      border-radius: 6px;
      font-weight: 600;
      font-size: 13px;
      text-align: center;
    }
    .meta-list { list-style: none; padding: 0; margin: 14px 0 0; font-size: 13px; color: var(--muted); }
    .meta-list li { margin: 6px 0; display: flex; align-items: center; gap: 8px; }
    .meta-list a { color: var(--text); text-decoration: none; }
    .meta-list a:hover { color: var(--accent); text-decoration: underline; }
    .sidebar-divider { border: 0; border-top: 1px solid var(--border); margin: 16px 0; }
    .pro-pill {
      display: inline-block;
      border: 1px solid var(--accent);
      color: var(--accent);
      font-size: 11px;
      font-weight: 700;
      border-radius: 99px;
      padding: 1px 8px;
    }

    /* Main Column: README Container */
    .readme-box {
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--bg);
      padding: 16px 20px 22px;
    }
    .readme-header {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .card-stack {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .svg-block { width: 100%; display: block; border-radius: 12px; }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
    }
    a.card-link { display: block; text-decoration: none; transition: transform 0.16s ease; }
    a.card-link:hover { transform: translateY(-2px); }
    .period-bar {
      text-align: center;
      font-size: 12px;
      color: var(--muted);
    }
    .period-bar button {
      background: none;
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 5px;
      padding: 2px 8px;
      margin: 0 3px;
      cursor: pointer;
      font-size: 11px;
    }
    .period-bar button.active { border-color: var(--accent); color: var(--accent); }
    .section-title {
      font-size: 15px;
      font-weight: 600;
      margin: 18px 0 10px;
      color: var(--text);
    }
    .portrait-drawer {
      margin-top: 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 16px;
      background: var(--surface);
      font-size: 13px;
    }
    .portrait-row {
      display: flex;
      gap: 16px;
      justify-content: center;
      flex-wrap: wrap;
      margin-top: 10px;
    }
    .portrait-row img { width: 200px; height: 200px; border-radius: 12px; }

    /* Native Pinned Repositories Section */
    .pinned-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    .pinned-item {
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 14px 16px;
      background: var(--bg);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
    }
    .pinned-item a.repo-name {
      color: #4493F8;
      font-weight: 600;
      font-size: 14px;
      text-decoration: none;
    }
    html[data-theme="light"] .pinned-item a.repo-name { color: #0969DA; }
    .pinned-item a.repo-name:hover { text-decoration: underline; }
    .pinned-desc { font-size: 12.5px; color: var(--muted); margin: 0; }
    .pinned-meta { font-size: 12px; color: var(--muted); display: flex; gap: 14px; align-items: center; }
    .lang-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 4px; }

    @media (max-width: 860px) {
      .gh-shell { grid-template-columns: 1fr; padding: 0 14px; }
      .avatar-wrap { width: 120px; height: 120px; }
      .sidebar { display: grid; grid-template-columns: 120px 1fr; gap: 14px; align-items: center; }
      .sidebar-extra { grid-column: 1 / -1; }
      .grid-2, .grid-3, .pinned-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="preview-controls">
    <div class="group">
      <strong>Local GitHub Profile Preview</strong>
      <span>(${config.username} — Live API snapshot ${data.fetchedAt.slice(0, 10)})</span>
    </div>
    <div class="group">
      <button id="btn-dark" class="ctrl-btn active" onclick="setTheme('dark')">Dark Theme</button>
      <button id="btn-light" class="ctrl-btn" onclick="setTheme('light')">Light Theme</button>
      <button id="btn-anim" class="ctrl-btn active" onclick="setMotion(false)">Animated SVGs</button>
      <button id="btn-static" class="ctrl-btn" onclick="setMotion(true)">Reduced Motion / Static</button>
    </div>
  </div>

  <header class="gh-topbar">
    <div class="gh-toprow">
      <div class="gh-brand">
        <svg height="26" viewBox="0 0 16 16" width="26" fill="currentColor"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>
        <span>${config.username}</span>
      </div>
      <div style="font-size:12px;color:var(--muted);">Interactive Pages Demo prepared separately · Pending Push Approval</div>
    </div>
    <nav class="gh-tabs">
      <div class="gh-tab active">Overview</div>
      <div class="gh-tab">Repositories <span class="gh-count">${data.metrics.publicRepos}</span></div>
      <div class="gh-tab">Projects</div>
      <div class="gh-tab">Packages</div>
      <div class="gh-tab">Stars <span class="gh-count">${data.metrics.starsReceived}</span></div>
    </nav>
  </header>

  <main class="gh-shell">
    <aside class="sidebar">
      <div class="avatar-wrap">
        <img src="../assets/avatars/avatar-hires-512.png" alt="${config.name} pixel portrait avatar" />
      </div>
      <div class="profile-names">
        <h1>${config.name}</h1>
        <div class="handle">${config.username} · ${config.pronouns}</div>
      </div>
      <div class="sidebar-extra">
        <p class="profile-bio">B.Tech CSE (MIT-ADT) · BS Data Science (IIT Madras) · Building Full-Stack, Applied AI &amp; Data Systems. From ideas to real systems.</p>
        <div class="edit-btn">Recommended Bio Preview</div>
        <ul class="meta-list">
          <li><strong>${data.user.followers}</strong> followers · <strong>${data.user.following}</strong> following</li>
          <li>📍 ${config.location}</li>
          <li>✉️ <a href="mailto:${config.links.email}">${config.links.email}</a></li>
          <li>🔗 <a href="${config.links.linkedin}" target="_blank" rel="noreferrer">in/swaraj-ingale-12745b332</a></li>
        </ul>
        <hr class="sidebar-divider" />
        <div style="font-size:13px;font-weight:600;margin-bottom:6px;">Highlights</div>
        <span class="pro-pill">STUDENT DEVELOPER</span>
      </div>
    </aside>

    <section>
      <div class="readme-box">
        <div class="readme-header">
          <span>${config.username} / README.md</span>
          <span id="state-label">dark · animated</span>
        </div>

        <div class="card-stack">
          <img id="svg-hero" class="svg-block" alt="Hero Banner" />
          <img id="svg-about" class="svg-block" alt="About & Stats" />
          <img id="svg-contrib" class="svg-block" alt="Contribution Grid" />
          <div class="period-bar">
            Period:
            <button id="p-last-year" class="active" onclick="setPeriod('last-year')">Last 365 Days (${data.periods['last-year'].totalContributions})</button>
            <button id="p-2026" onclick="setPeriod('2026')">2026 (${data.periods['2026']?.totalContributions ?? 0})</button>
            <button id="p-2025" onclick="setPeriod('2025')">2025 (${data.periods['2025']?.totalContributions ?? 0})</button>
          </div>
          <img id="svg-stack" class="svg-block" alt="Tech Stack" />

          <h3 class="section-title" style="margin:6px 0 2px;">Featured Projects</h3>
          <div class="grid-2">
            ${config.featuredRepos.map((p) => `<a class="card-link" href="https://github.com/${config.username}/${p.repo}" target="_blank" rel="noreferrer"><img class="svg-block proj-img" data-repo="${p.repo}" alt="${p.title}" /></a>`).join('\n')}
          </div>

          <img id="svg-langs" class="svg-block" alt="Language 10x10 Composition" />
          <img id="svg-timeline" class="svg-block" alt="Git Timeline" />

          <h3 class="section-title" style="margin:6px 0 2px;">Connect</h3>
          <div class="grid-3">
            <a class="card-link" href="${config.links.github}" target="_blank" rel="noreferrer"><img class="svg-block link-img" data-kind="github" alt="GitHub" /></a>
            <a class="card-link" href="${config.links.linkedin}" target="_blank" rel="noreferrer"><img class="svg-block link-img" data-kind="linkedin" alt="LinkedIn" /></a>
            <a class="card-link" href="mailto:${config.links.email}"><img class="svg-block link-img" data-kind="email" alt="Email" /></a>
          </div>

          <img id="svg-footer" class="svg-block" alt="Footer" />
        </div>

        <details class="portrait-drawer" open>
          <summary><strong>Personalized SVG Portrait Preview (Animated &amp; Reduced-Motion)</strong></summary>
          <div class="portrait-row">
            <img id="svg-portrait-anim" alt="Animated 64x64 pixel portrait" />
            <img id="svg-portrait-static" alt="Static reduced-motion 64x64 pixel portrait" />
          </div>
        </details>
      </div>

      <h2 class="section-title">Recommended Pinned Repositories (Native GitHub Preview)</h2>
      <div class="pinned-grid">
        ${config.featuredRepos.map((p) => {
          const r = repoMap.get(p.repo) || {};
          return `<div class="pinned-item">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <a class="repo-name" href="https://github.com/${config.username}/${p.repo}" target="_blank" rel="noreferrer">${p.repo}</a>
                <span style="font-size:11px;border:1px solid var(--border);border-radius:99px;padding:0 7px;color:var(--muted);">Public</span>
              </div>
              <p class="pinned-desc">${p.summary}</p>
            </div>
            <div class="pinned-meta">
              <span><span class="lang-dot" style="background:var(--accent);"></span>${r.primaryLanguage || p.stack[0]}</span>
              <span>★ ${r.stars ?? 0}</span>
              <span>⑂ ${r.forks ?? 0}</span>
            </div>
          </div>`;
        }).join('\n')}
      </div>
    </section>
  </main>

  <script>
    let currentTheme = 'dark';
    let currentStatic = false;
    let currentPeriod = 'last-year';

    function assetPrefix() {
      return currentStatic ? \`../cards/\${currentTheme}/static\` : \`../cards/\${currentTheme}\`;
    }

    function updateCards() {
      const p = assetPrefix();
      document.documentElement.setAttribute('data-theme', currentTheme);
      document.getElementById('svg-hero').src = \`\${p}/hero.svg\`;
      document.getElementById('svg-about').src = \`\${p}/about-and-stats.svg\`;
      document.getElementById('svg-contrib').src = \`\${p}/contributions-\${currentPeriod}.svg\`;
      document.getElementById('svg-stack').src = \`\${p}/stack.svg\`;
      document.getElementById('svg-langs').src = \`\${p}/languages.svg\`;
      document.getElementById('svg-timeline').src = \`\${p}/timeline.svg\`;
      document.getElementById('svg-footer').src = \`\${p}/footer.svg\`;

      document.querySelectorAll('.proj-img').forEach((img) => {
        img.src = \`\${p}/project-\${img.dataset.repo}.svg\`;
      });
      document.querySelectorAll('.link-img').forEach((img) => {
        img.src = \`\${p}/link-\${img.dataset.kind}.svg\`;
      });

      document.getElementById('svg-portrait-anim').src = \`../assets/avatars/portrait-readme-\${currentTheme}.svg\`;
      document.getElementById('svg-portrait-static').src = \`../assets/avatars/portrait-readme-static-\${currentTheme}.svg\`;

      document.getElementById('state-label').textContent = \`\${currentTheme} · \${currentStatic ? 'static (reduced-motion)' : 'animated'}\`;
    }

    window.setTheme = (mode) => {
      currentTheme = mode;
      document.getElementById('btn-dark').classList.toggle('active', mode === 'dark');
      document.getElementById('btn-light').classList.toggle('active', mode === 'light');
      updateCards();
    };

    window.setMotion = (isStatic) => {
      currentStatic = isStatic;
      document.getElementById('btn-anim').classList.toggle('active', !isStatic);
      document.getElementById('btn-static').classList.toggle('active', isStatic);
      updateCards();
    };

    window.setPeriod = (periodKey) => {
      currentPeriod = periodKey;
      document.querySelectorAll('.period-bar button').forEach((b) => b.classList.remove('active'));
      const btn = document.getElementById(\`p-\${periodKey}\`);
      if (btn) btn.classList.add('active');
      updateCards();
    };

    updateCards();
  </script>
</body>
</html>`;

  await fs.writeFile(OUT_HTML, html, 'utf8');
  console.log('Built local GitHub profile preview at:', OUT_HTML);
}

main();
