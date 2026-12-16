import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ConfigSchema, GithubDataSchema } from './schemas.mjs';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const OUT_DATA = path.join(ROOT, 'profile', 'data', 'github-data.json');

/**
 * Resolve GitHub auth token safely:
 * 1. GITHUB_TOKEN / GH_TOKEN env var (standard in GitHub Actions and local overrides)
 * 2. Local `gh auth token` CLI keyring (only in local interactive shells)
 */
async function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try {
    const { stdout } = await execFileAsync('gh', ['auth', 'token'], { timeout: 5000 });
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

async function graphqlRequest(query, variables, token, retries = 3) {
  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': 'Swaraj0160-Profile-Engine/1.0',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query, variables }),
      });

      const remaining = res.headers.get('x-ratelimit-remaining');
      if (res.status === 403 && remaining === '0') {
        const resetTs = Number(res.headers.get('x-ratelimit-reset') || 0) * 1000;
        throw new Error(`GitHub GraphQL rate limit exhausted until ${new Date(resetTs).toISOString()}`);
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }
      const body = await res.json();
      if (body.errors?.length) {
        throw new Error(`GraphQL Error: ${body.errors.map((e) => e.message).join('; ')}`);
      }
      return body.data;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastErr;
}

function summarizeCalendar(label, from, to, coll) {
  const weeks = (coll.contributionCalendar?.weeks || []).map((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      weekday: d.weekday,
    }))
  );
  const flat = weeks.flat();
  let activeDays = 0;
  let longestStreak = 0;
  let running = 0;
  for (const d of flat) {
    if (d.count > 0) {
      activeDays++;
      running++;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak up to latest recorded date <= today (UTC)
  const todayIso = new Date().toISOString().slice(0, 10);
  let idx = flat.length - 1;
  while (idx >= 0 && flat[idx].date > todayIso) idx--;
  let currentStreak = 0;
  if (idx >= 0) {
    if (flat[idx].count === 0 && idx > 0 && flat[idx - 1].count > 0) {
      idx -= 1; // Today hasn't ended yet, streak through yesterday
    }
    while (idx >= 0 && flat[idx].count > 0) {
      currentStreak++;
      idx--;
    }
  }

  return {
    label,
    from,
    to,
    totalContributions: coll.contributionCalendar?.totalContributions ?? 0,
    commitContributions: coll.totalCommitContributions ?? 0,
    repositoryContributions: coll.totalRepositoryContributions ?? 0,
    prContributions: coll.totalPullRequestContributions ?? 0,
    issueContributions: coll.totalIssueContributions ?? 0,
    reviewContributions: coll.totalPullRequestReviewContributions ?? 0,
    activeDays,
    currentStreak,
    longestStreak,
    weeks,
  };
}

function allocateHundredCells(langList) {
  const total = langList.reduce((acc, l) => acc + l.bytes, 0);
  if (total === 0) return [];
  const raw = langList.map((l) => {
    const exact = (l.bytes / total) * 100;
    const floor = Math.floor(exact);
    return {
      ...l,
      percentage: Number(exact.toFixed(2)),
      cells100: floor,
      rem: exact - floor,
    };
  });
  let used = raw.reduce((acc, r) => acc + r.cells100, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem);
  for (const r of byRem) {
    if (used >= 100) break;
    r.cells100 += 1;
    used += 1;
  }
  return raw
    .filter((r) => r.cells100 > 0)
    .sort((a, b) => b.bytes - a.bytes)
    .map(({ rem, ...rest }) => rest);
}

async function fetchPublicProfileData(username, token) {
  // Paginate strictly PUBLIC repositories owned by user (privacy-filter enforces PUBLIC only)
  const allPublicRepos = [];
  let cursor = null;
  let userMeta = null;
  let rollingCollection = null;

  const repoPageQuery = `
    query($login: String!, $after: String) {
      user(login: $login) {
        login
        name
        bio
        location
        followers { totalCount }
        following { totalCount }
        repositories(
          first: 50
          after: $after
          ownerAffiliations: OWNER
          privacy: PUBLIC
          orderBy: { field: PUSHED_AT, direction: DESC }
        ) {
          pageInfo { hasNextPage endCursor }
          nodes {
            name
            description
            url
            homepageUrl
            isFork
            isArchived
            stargazerCount
            forkCount
            pushedAt
            primaryLanguage { name color }
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node { name color }
              }
            }
            repositoryTopics(first: 12) {
              nodes { topic { name } }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          totalRepositoryContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          contributionYears
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                date
                weekday
              }
            }
          }
        }
      }
    }
  `;

  while (true) {
    const data = await graphqlRequest(repoPageQuery, { login: username, after: cursor }, token);
    const u = data.user;
    if (!u) throw new Error(`GitHub user ${username} not found`);

    if (!userMeta) {
      userMeta = {
        login: u.login,
        name: u.name,
        bio: u.bio,
        location: u.location,
        followers: u.followers.totalCount,
        following: u.following.totalCount,
      };
      rollingCollection = u.contributionsCollection;
    }

    allPublicRepos.push(...u.repositories.nodes);
    if (!u.repositories.pageInfo.hasNextPage) break;
    cursor = u.repositories.pageInfo.endCursor;
  }

  // Fetch per-year contribution calendars for every contribution year reported (e.g., 2026, 2025)
  const years = [...(rollingCollection.contributionYears || [])].sort((a, b) => b - a);
  const periods = {};

  const rollingDays = rollingCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  periods['last-year'] = summarizeCalendar(
    'Last 365 Days',
    rollingDays[0]?.date || '',
    rollingDays[rollingDays.length - 1]?.date || '',
    rollingCollection
  );

  for (const yr of years.slice(0, 3)) {
    const fromIso = `${yr}-01-01T00:00:00Z`;
    const toIso = `${yr}-12-31T23:59:59Z`;
    const qYear = `
      query($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) {
          contributionsCollection(from: $from, to: $to) {
            totalCommitContributions
            totalRepositoryContributions
            totalIssueContributions
            totalPullRequestContributions
            totalPullRequestReviewContributions
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  contributionCount
                  date
                  weekday
                }
              }
            }
          }
        }
      }
    `;
    const yd = await graphqlRequest(qYear, { login: username, from: fromIso, to: toIso }, token);
    periods[String(yr)] = summarizeCalendar(
      `Year ${yr}`,
      `${yr}-01-01`,
      `${yr}-12-31`,
      yd.user.contributionsCollection
    );
  }

  // Aggregate language bytes strictly across eligible PUBLIC non-fork repositories
  const langMap = new Map();
  let eligibleRepoCount = 0;
  for (const r of allPublicRepos) {
    if (r.isFork || r.isArchived) continue;
    eligibleRepoCount++;
    for (const edge of r.languages.edges || []) {
      const prev = langMap.get(edge.node.name) || { name: edge.node.name, bytes: 0, color: edge.node.color || '#FF8A24' };
      prev.bytes += edge.size;
      langMap.set(edge.node.name, prev);
    }
  }

  const totalBytes = [...langMap.values()].reduce((s, x) => s + x.bytes, 0);
  const breakdown = allocateHundredCells([...langMap.values()]);

  const starsReceived = allPublicRepos.reduce((s, r) => s + r.stargazerCount, 0);
  const forksReceived = allPublicRepos.reduce((s, r) => s + r.forkCount, 0);

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: 'github-api',
    user: userMeta,
    metrics: {
      publicRepos: allPublicRepos.length,
      publicNonForkRepos: allPublicRepos.filter((r) => !r.isFork).length,
      starsReceived,
      forksReceived,
      contributionsLastYear: periods['last-year'].totalContributions,
      commitsLastYear: periods['last-year'].commitContributions,
      repoCreationsLastYear: periods['last-year'].repositoryContributions,
      prsLastYear: periods['last-year'].prContributions,
      issuesLastYear: periods['last-year'].issueContributions,
    },
    contributionYears: years,
    periods,
    languages: {
      totalBytes,
      eligibleRepoCount,
      breakdown,
    },
    publicRepositories: allPublicRepos.map((r) => ({
      name: r.name,
      description: r.description,
      url: r.url,
      homepageUrl: r.homepageUrl || null,
      isFork: r.isFork,
      isArchived: r.isArchived,
      stars: r.stargazerCount,
      forks: r.forkCount,
      primaryLanguage: r.primaryLanguage?.name || null,
      topics: (r.repositoryTopics?.nodes || []).map((t) => t.topic.name),
      pushedAt: r.pushedAt,
    })),
  };

  return GithubDataSchema.parse(payload);
}

async function main() {
  const cfg = ConfigSchema.parse(JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8')));
  await fs.mkdir(path.dirname(OUT_DATA), { recursive: true });

  const token = await resolveToken();
  if (!token) {
    console.warn('No GitHub token found; checking preserved data...');
  }

  try {
    const fresh = await fetchPublicProfileData(cfg.username, token);
    await fs.writeFile(OUT_DATA, JSON.stringify(fresh, null, 2), 'utf8');
    console.log(
      `Fetched live GitHub metrics for ${cfg.username}: ` +
      `${fresh.metrics.publicRepos} public repos, ${fresh.metrics.starsReceived} stars, ` +
      `${fresh.metrics.contributionsLastYear} contributions (last year), ${fresh.user.followers} followers.`
    );
  } catch (err) {
    console.error(`API fetch failed: ${err.message}`);
    try {
      const existing = JSON.parse(await fs.readFile(OUT_DATA, 'utf8'));
      GithubDataSchema.parse(existing);
      console.warn('Preserved previous valid github-data.json output safely.');
    } catch {
      process.exit(1);
    }
  }
}

main();
