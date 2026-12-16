import React, { useMemo, useState } from 'react';
import { Sun, Moon, ExternalLink, GitBranch, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import rawConfig from '../../profile/config.json';
import rawData from '../../profile/data/github-data.json';

const GLYPHS: Record<string, string[]> = {
  S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  A: ['01110', '11011', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10011', '10011', '11110', '10110', '10011', '10011'],
  J: ['00111', '00011', '00011', '00011', '10011', '11011', '01110'],
};

const ROW_SHADES = ['#FFE5C4', '#FFC98B', '#FFA44A', '#FF8A24', '#EA7318', '#D45E12', '#B84B0B'];

function levelColor(count: number): string {
  if (count <= 0) return 'var(--grid-0)';
  if (count <= 2) return 'var(--grid-1)';
  if (count <= 5) return 'var(--grid-2)';
  if (count <= 10) return 'var(--grid-3)';
  return 'var(--grid-4)';
}

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [periodKey, setPeriodKey] = useState<string>('last-year');
  const [hoverDay, setHoverDay] = useState<{ date: string; count: number } | null>(null);
  const [stackFilter, setStackFilter] = useState<string>('All');
  const [expandedRepo, setExpandedRepo] = useState<string | null>('Internship-Management-System');
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 300, y: 80 });

  const period = (rawData.periods as Record<string, any>)[periodKey] || (rawData.periods as Record<string, any>)['last-year'];
  const repoMetaMap = useMemo(
    () => new Map(rawData.publicRepositories.map((r) => [r.name, r])),
    []
  );

  const filterTags = ['All', 'Next.js', 'PHP', 'Python', 'MySQL', 'PostgreSQL'];
  const filteredProjects = useMemo(() => {
    if (stackFilter === 'All') return rawConfig.featuredRepos;
    return rawConfig.featuredRepos.filter((p) =>
      p.stack.some((s) => s.toLowerCase().includes(stackFilter.toLowerCase()))
    );
  }, [stackFilter]);

  return (
    <div data-theme={theme} style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      <div className="container">
        <div className="topbar">
          <div className="mono" style={{ fontSize: 13 }}>
            <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{rawConfig.username}</span> / interactive-dashboard
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <a className="btn" href={rawConfig.links.github} target="_blank" rel="noreferrer">
              GitHub Profile <ExternalLink size={13} />
            </a>
            <button className="btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>

        <section
          className="card hero-card"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          }}
        >
          <div
            className="pixel-field"
            style={{
              background: `radial-gradient(240px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255,138,36,0.22), transparent 70%)`,
            }}
          />
          <img className="avatar-img" src="./avatar-hires-512.png" alt={rawConfig.name} />
          <div>
            <div className="pixel-word" aria-label="SWARAJ">
              {'SWARAJ'.split('').map((ch, idx) => (
                <div className="pixel-letter" key={idx}>
                  {GLYPHS[ch].map((row, r) => (
                    <div className="pixel-row" key={r}>
                      {row.split('').map((bit, c) =>
                        bit === '1' ? (
                          <div className="sq" key={c} style={{ background: ROW_SHADES[r] }} />
                        ) : (
                          <div style={{ width: 8, height: 8 }} key={c} />
                        )
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="mono" style={{ marginTop: 12, fontSize: 13, letterSpacing: 2.5, fontWeight: 700 }}>
              {rawConfig.headline}
            </div>
            <div className="mono" style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
              &gt; {rawConfig.tagline} · {rawConfig.educationSummary}
            </div>
          </div>
        </section>

        <section className="kpi-grid">
          <div className="kpi-box">
            <div className="kpi-val mono">{rawData.metrics.publicRepos}</div>
            <div className="kpi-lbl">Public Repositories ({rawData.metrics.publicNonForkRepos} original)</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-val mono">{rawData.metrics.starsReceived}</div>
            <div className="kpi-lbl">Stars Received ({rawData.metrics.forksReceived} fork)</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-val mono">{rawData.metrics.contributionsLastYear}</div>
            <div className="kpi-lbl">Public Contribs ({rawData.metrics.commitsLastYear} commits · {(rawData.metrics as any).repoCreationsLastYear ?? 0} repos)</div>
          </div>
          <div className="kpi-box">
            <div className="kpi-val mono">{rawData.user.followers}</div>
            <div className="kpi-lbl">Followers · {rawData.user.following} following</div>
          </div>
        </section>

        <section className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div>
              <strong className="mono">Contribution Grid Dashboard</strong>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                {hoverDay
                  ? `${hoverDay.date}: ${hoverDay.count} contributions`
                  : `${period.totalContributions} contributions · ${period.activeDays} active days · longest streak ${period.longestStreak}d`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {Object.entries(rawData.periods).map(([key, p]: [string, any]) => (
                <button
                  key={key}
                  className={`btn ${periodKey === key ? 'active' : ''}`}
                  onClick={() => setPeriodKey(key)}
                >
                  {p.label} ({p.totalContributions})
                </button>
              ))}
            </div>
          </div>
          <div className="heatmap-wrap">
            <div className="heatmap-grid">
              {period.weeks.map((week: any[], wi: number) => (
                <div className="heatmap-col" key={wi}>
                  {week.map((day: any) => (
                    <div
                      key={day.date}
                      className="hcell"
                      style={{ background: levelColor(day.count) }}
                      title={`${day.date}: ${day.count} contributions`}
                      onMouseEnter={() => setHoverDay({ date: day.date, count: day.count })}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <strong className="mono">Featured Public Projects & Case Studies</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {filterTags.map((tag) => (
                <button key={tag} className={`btn ${stackFilter === tag ? 'active' : ''}`} onClick={() => setStackFilter(tag)}>
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2">
            {filteredProjects.map((proj) => {
              const meta = repoMetaMap.get(proj.repo);
              const isOpen = expandedRepo === proj.repo;
              return (
                <div className="proj-card" key={proj.repo}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <a
                      href={`https://github.com/${rawConfig.username}/${proj.repo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mono"
                      style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}
                    >
                      {proj.title}
                    </a>
                    {proj.flagship && (
                      <span className="chip" style={{ color: 'var(--accent)', borderColor: 'var(--accent)' }}>
                        <Sparkles size={10} /> Flagship
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13 }}>{proj.summary}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Problem solved: {proj.problem}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {proj.stack.map((s) => (
                      <span className="chip mono" key={s}>{s}</span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {meta?.primaryLanguage} · ★ {meta?.stars ?? 0} · ⑂ {meta?.forks ?? 0}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {proj.demoUrl && (
                        <a className="btn" href={proj.demoUrl} target="_blank" rel="noreferrer">
                          Live Demo <ExternalLink size={12} />
                        </a>
                      )}
                      {proj.caseStudy && (
                        <button className="btn" onClick={() => setExpandedRepo(isOpen ? null : proj.repo)}>
                          Architecture {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                  {isOpen && proj.caseStudy && (
                    <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 12 }}>
                      <div><strong>Impact:</strong> {proj.caseStudy.impact}</div>
                      <div className="arch-flow">
                        {proj.caseStudy.architecture.split('+').map((step, i) => (
                          <span className="arch-node mono" key={i}>{step.trim()}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="mono" style={{ fontWeight: 700, marginBottom: 10 }}>
            <GitBranch size={14} style={{ verticalAlign: 'middle', color: 'var(--accent)' }} /> Engineering Timeline
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rawConfig.timeline.map((t, i) => (
              <div key={i} className="kpi-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 14px' }}>
                <div>
                  <span className="chip mono" style={{ marginRight: 8, color: 'var(--accent)' }}>{t.tag}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{t.title}</span>
                </div>
                <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{t.date}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
export default App;
