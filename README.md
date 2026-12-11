# Trending Repositories CLI

A small Node.js command-line tool that lists public GitHub repositories created recently, sorted by star count. It uses GitHub's unauthenticated REST API; no token or third-party dependencies are needed.

## Requirements

- Node.js 18 or newer
- Internet access to `api.github.com`

## Install

From this project directory, install the command globally:

```sh
npm install -g .
```

Or run it without installing:

```sh
npm start -- --duration month --limit 20
```

## Usage

```sh
trending-repos [--duration day|week|month|year] [--limit number]
```

Options:

- `--duration`: Search repositories created since the selected cutoff (`day`, `week`, `month`, or `year`). Defaults to `week`.
- `--limit`: Number of results to display. Must be a positive whole number. Defaults to `10`.
- `--help`: Show command help.

Example:

```sh
trending-repos --duration month --limit 20
```

The output includes each repository's name, star count, primary language, description, and GitHub URL. Results are sorted by stars descending. GitHub Search defines this time filter by repository creation date, so it reflects newly created popular repositories rather than star gains on older repositories. Unauthenticated GitHub API rate limits apply.

project https://roadmap.sh/projects/github-trending-cli
