import { z } from 'zod';

export const ConfigSchema = z.object({
  username: z.string().min(1),
  name: z.string().min(1),
  pronouns: z.string().optional(),
  headline: z.string().min(1),
  tagline: z.string().min(1),
  footerPrompt: z.string().min(1),
  educationSummary: z.string().min(1),
  focus: z.string().min(1),
  location: z.string().min(1),
  links: z.object({
    github: z.string().url(),
    linkedin: z.string().url(),
    email: z.string().email(),
  }),
  about: z.object({
    summary: z.string().min(1),
    bullets: z.array(z.object({
      icon: z.string(),
      text: z.string().min(1),
    })).min(1),
  }),
  techGroups: z.array(z.object({
    category: z.string(),
    items: z.array(z.object({
      label: z.string(),
      slug: z.string(),
      color: z.string(),
    })),
  })),
  featuredRepos: z.array(z.object({
    repo: z.string(),
    title: z.string(),
    flagship: z.boolean().optional(),
    summary: z.string(),
    problem: z.string(),
    stack: z.array(z.string()),
    demoUrl: z.string().url().nullable(),
    caseStudy: z.object({
      architecture: z.string(),
      impact: z.string(),
    }).optional(),
  })),
  timeline: z.array(z.object({
    branch: z.string(),
    date: z.string(),
    title: z.string(),
    tag: z.string(),
  })),
});

export const DaySchema = z.object({
  date: z.string(),
  count: z.number().int().min(0),
  weekday: z.number().int().min(0).max(6),
});

export const PeriodStatsSchema = z.object({
  label: z.string(),
  from: z.string(),
  to: z.string(),
  totalContributions: z.number().int().min(0),
  commitContributions: z.number().int().min(0),
  repositoryContributions: z.number().int().min(0).default(0),
  prContributions: z.number().int().min(0),
  issueContributions: z.number().int().min(0),
  reviewContributions: z.number().int().min(0),
  activeDays: z.number().int().min(0),
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
  weeks: z.array(z.array(DaySchema)),
});

export const GithubDataSchema = z.object({
  fetchedAt: z.string(),
  source: z.enum(['github-api', 'fixture-fallback']),
  user: z.object({
    login: z.string(),
    name: z.string().nullable(),
    bio: z.string().nullable(),
    location: z.string().nullable(),
    followers: z.number().int().min(0),
    following: z.number().int().min(0),
  }),
  metrics: z.object({
    publicRepos: z.number().int().min(0),
    publicNonForkRepos: z.number().int().min(0),
    starsReceived: z.number().int().min(0),
    forksReceived: z.number().int().min(0),
    contributionsLastYear: z.number().int().min(0),
    commitsLastYear: z.number().int().min(0),
    repoCreationsLastYear: z.number().int().min(0).default(0),
    prsLastYear: z.number().int().min(0),
    issuesLastYear: z.number().int().min(0),
  }),
  contributionYears: z.array(z.number().int()),
  periods: z.record(z.string(), PeriodStatsSchema),
  languages: z.object({
    totalBytes: z.number().int().min(0),
    eligibleRepoCount: z.number().int().min(0),
    breakdown: z.array(z.object({
      name: z.string(),
      bytes: z.number().int().min(0),
      percentage: z.number().min(0),
      cells100: z.number().int().min(0).max(100),
      color: z.string(),
    })),
  }),
  publicRepositories: z.array(z.object({
    name: z.string(),
    description: z.string().nullable(),
    url: z.string().url(),
    homepageUrl: z.string().nullable(),
    isFork: z.boolean(),
    isArchived: z.boolean(),
    stars: z.number().int().min(0),
    forks: z.number().int().min(0),
    primaryLanguage: z.string().nullable(),
    topics: z.array(z.string()),
    pushedAt: z.string(),
  })),
});
