#!/usr/bin/env node

const DURATIONS = new Set(["day", "week", "month", "year"]);
const PAGE_SIZE = 100;

function usage() {
  return `Usage: trending-repos [--duration day|week|month|year] [--limit number]

Options:
  --duration  How far back to search (default: week)
  --limit     Number of repositories to display (default: 10)
  --help      Show this help`;
}

function parseArgs(args) {
  const options = { duration: "week", limit: 10 };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--help" || arg === "-h") return { ...options, help: true };
    if (arg !== "--duration" && arg !== "--limit") {
      throw new Error(`Unknown option: ${arg}\n\n${usage()}`);
    }
    const value = args[i + 1];
    if (!value || value.startsWith("--")) throw new Error(`${arg} requires a value.`);
    i += 1;
    if (arg === "--duration") {
      if (!DURATIONS.has(value)) throw new Error(`Invalid duration "${value}". Choose day, week, month, or year.`);
      options.duration = value;
    } else {
      if (!/^\d+$/.test(value) || Number(value) < 1) throw new Error("--limit must be a positive whole number.");
      options.limit = Number(value);
    }
  }
  return options;
}

function cutoffDate(duration) {
  const date = new Date();
  if (duration === "day") date.setDate(date.getDate() - 1);
  if (duration === "week") date.setDate(date.getDate() - 7);
  if (duration === "month") date.setMonth(date.getMonth() - 1);
  if (duration === "year") date.setFullYear(date.getFullYear() - 1);
  return date.toISOString().slice(0, 10);
}

async function fetchRepositories(duration, limit) {
  const since = cutoffDate(duration);
  const repositories = [];
  const pages = Math.ceil(limit / PAGE_SIZE);

  for (let page = 1; page <= pages; page += 1) {
    const params = new URLSearchParams({
      q: `created:>${since}`,
      sort: "stars",
      order: "desc",
      per_page: String(Math.min(PAGE_SIZE, limit - repositories.length)),
      page: String(page),
    });
    let response;
    try {
      response = await fetch(`https://api.github.com/search/repositories?${params}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "trending-repos-cli" },
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      throw new Error(`Could not reach the GitHub API: ${error.message}`);
    }

    if (!response.ok) {
      let detail = `${response.status} ${response.statusText}`;
      try {
        const body = await response.json();
        if (body.message) detail = body.message;
      } catch { /* Keep the HTTP status as the useful error. */ }
      if (response.status === 403 || response.status === 429) {
        detail += ". GitHub's unauthenticated API rate limit may have been reached; try again later.";
      }
      throw new Error(`GitHub API request failed: ${detail}`);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("GitHub returned an invalid JSON response.");
    }
    if (!Array.isArray(data.items)) throw new Error("GitHub returned an unexpected response format.");
    repositories.push(...data.items);
    if (repositories.length >= limit || data.items.length < PAGE_SIZE) break;
  }

  return repositories
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, limit);
}

function printRepositories(repositories, duration) {
  if (repositories.length === 0) {
    console.log(`No repositories found for the last ${duration}.`);
    return;
  }
  console.log(`Trending GitHub repositories — last ${duration} (${repositories.length})\n`);
  repositories.forEach((repo, index) => {
    const description = (repo.description || "No description provided.").replace(/\s+/g, " ");
    console.log(`${String(index + 1).padStart(2)}. ${repo.full_name}`);
    console.log(`    ★ ${repo.stargazers_count.toLocaleString()}  |  ${repo.language || "Not specified"}`);
    console.log(`    ${description}`);
    console.log(`    ${repo.html_url}\n`);
  });
}

try {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
  } else {
    const repositories = await fetchRepositories(options.duration, options.limit);
    printRepositories(repositories, options.duration);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
