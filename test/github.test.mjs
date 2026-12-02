import test from 'node:test'
import assert from 'node:assert/strict'
import { GitHubError, createGitHubApi } from '../src/github.js'

const TOKEN = 'ghp_unit_test_secret_token'

function response(body, { status = 200, headers = {} } = {}) {
  const normalizedHeaders = Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), String(value)]),
  )
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: name => normalizedHeaders[name.toLowerCase()] ?? null },
    text: async () => typeof body === 'string' ? body : JSON.stringify(body),
  }
}

function mockFetch(handler) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const call = { url: String(url), init }
    calls.push(call)
    return handler(call)
  }
  return { calls, fetchImpl }
}

function pathname(call) {
  return new URL(call.url).pathname
}

function makeRepo(fullName, overrides = {}) {
  const [owner, name] = fullName.split('/')
  return {
    id: Math.abs(fullName.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)),
    name,
    full_name: fullName,
    owner: { id: 100, login: owner },
    description: `Repo ${fullName}`,
    has_issues: true,
    open_issues_count: 1,
    clone_url: `https://github.com/${fullName}.git`,
    ssh_url: `git@github.com:${fullName}.git`,
    html_url: `https://github.com/${fullName}`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z',
    ...overrides,
  }
}

function makeIssue(repoFullName, number, overrides = {}) {
  return {
    id: number * 1000,
    number,
    title: `Issue #${number}`,
    body: `## Details\nFix item #${number}`,
    state: 'open',
    state_reason: null,
    user: { id: 1, login: 'octocat' },
    assignees: [],
    labels: [],
    milestone: null,
    comments: 0,
    html_url: `https://github.com/${repoFullName}/issues/${number}`,
    repository_url: `https://api.github.com/repos/${repoFullName}`,
    repository: makeRepo(repoFullName),
    created_at: '2026-11-18T10:00:00Z',
    updated_at: '2026-11-20T12:00:00Z',
    closed_at: null,
    ...overrides,
  }
}

test('load fetches accessible repos and global issues, filters out PRs, and normalizes GitHub issue fields', async () => {
  const { calls, fetchImpl } = mockFetch((call) => {
    assert.equal(call.init.headers.authorization, `Bearer ${TOKEN}`)
    const path = pathname(call)
    if (path === '/user') {
      return response({ id: 1, login: 'octocat', name: 'The Octocat', email: 'octo@example.invalid' })
    }
    if (path === '/user/repos') {
      return response([
        makeRepo('acme-org/service-a'),
        makeRepo('octocat/my-new-repo'),
      ])
    }
    if (path === '/issues') {
      const url = new URL(call.url)
      assert.equal(url.searchParams.get('filter'), 'all')
      assert.equal(url.searchParams.get('state'), 'all')
      return response([
        makeIssue('octocat/my-new-repo', 1, {
          title: 'Crash on login',
          labels: [{ id: 10, name: 'bug', color: 'd73a4a' }],
          assignees: [],
          milestone: { number: 3, title: 'v1.0' },
          comments: 2,
        }),
        makeIssue('acme-org/service-a', 9, {
          title: 'Support OAuth',
          labels: [{ id: 11, name: 'enhancement', color: 'a2eeef' }],
          assignees: [{ id: 1, login: 'octocat' }],
          user: { id: 2, login: 'teammate' },
        }),
        makeIssue('octocat/my-new-repo', 2, {
          title: 'PR should be excluded',
          pull_request: { url: 'https://api.github.com/repos/octocat/my-new-repo/pulls/2' },
        }),
        makeIssue('acme-org/service-a', 5, {
          title: 'Old completed issue',
          state: 'closed',
          state_reason: 'completed',
        }),
        makeIssue('acme-org/service-a', 4, {
          title: 'Skipped issue',
          state: 'closed',
          state_reason: 'not_planned',
        }),
      ])
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })
  const result = await api.load({ token: TOKEN })

  assert.equal(result.user.username, 'octocat')
  assert.deepEqual(result.organizations.map(item => item.id), ['octocat', 'acme-org'])
  assert.equal(result.selectedOrganizationId, 'all')
  assert.equal(result.selectedProjectId, 'all')
  assert.deepEqual(result.projects.map(item => item.id), ['acme-org/service-a', 'octocat/my-new-repo'])

  // 4 real issues (PR excluded)
  assert.equal(result.items.length, 4)
  assert.equal(result.totalCount, 4)
  assert.equal(result.hasMore, false)

  const [bugIssue, featureIssue, closedIssue, notPlannedIssue] = result.items
  assert.equal(bugIssue.id, 'octocat/my-new-repo#1')
  assert.equal(bugIssue.serialNumber, '#1')
  assert.equal(bugIssue.organizationId, 'octocat')
  assert.equal(bugIssue.categoryId, 'Bug')
  assert.equal(bugIssue.statusStageId, '1')
  assert.equal(bugIssue.webUrl, 'https://github.com/octocat/my-new-repo/issues/1')
  assert.deepEqual(bugIssue.relations, ['participant'])
  assert.equal(bugIssue.customFieldValues.length, 2)
  assert.equal(bugIssue.customFieldValues[0].displayValue, 'v1.0')

  assert.equal(featureIssue.id, 'acme-org/service-a#9')
  assert.equal(featureIssue.categoryId, 'Req')
  assert.equal(featureIssue.statusStageId, '2')
  assert.deepEqual(featureIssue.relations, ['assigned'])
  assert.equal(featureIssue.assignedTo.name, 'octocat')

  assert.equal(closedIssue.statusStageId, '4')
  assert.equal(notPlannedIssue.statusStageId, '5')
  assert.equal(calls.length, 3)
})

test('load supports filtering by single repository and falls back to per-repo scanning when /issues is forbidden', async () => {
  const { calls, fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    if (path === '/user') {
      return response({ id: 1, login: 'octocat' })
    }
    if (path === '/user/repos') {
      return response([
        makeRepo('octocat/disabled-issues', { has_issues: false, open_issues_count: 0 }),
        makeRepo('octocat/repo-a', { open_issues_count: 2 }),
        makeRepo('octocat/repo-b', { open_issues_count: 1 }),
      ])
    }
    if (path === '/issues') {
      return response({ message: 'Resource not accessible by personal access token' }, { status: 403 })
    }
    if (path === '/repos/octocat/repo-a/issues') {
      return response([
        makeIssue('octocat/repo-a', 10),
        makeIssue('octocat/repo-a', 9),
      ])
    }
    if (path === '/repos/octocat/repo-b/issues') {
      return response([
        makeIssue('octocat/repo-b', 3),
      ])
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })

  // Fallback on 403 when projectId === 'all'
  const page1 = await api.load({ token: TOKEN, pageSize: 2 })
  assert.deepEqual(page1.items.map(i => i.id), ['octocat/repo-a#10', 'octocat/repo-a#9'])
  assert.equal(page1.hasMore, true)
  assert.deepEqual(page1.nextCursor, { projectIndex: 2, page: 1, offset: 0, anchorId: '', mode: 'repos' })

  const page2 = await api.load({ token: TOKEN, pageSize: 2, cursor: page1.nextCursor })
  assert.deepEqual(page2.items.map(i => i.id), ['octocat/repo-b#3'])
  assert.equal(page2.hasMore, false)
  assert.equal(page2.nextCursor, null)

  // Single repository load hits /repos/:owner/:repo/issues directly
  const single = await api.load({ token: TOKEN, organizationId: 'octocat', projectId: 'octocat/repo-b' })
  assert.deepEqual(single.items.map(i => i.id), ['octocat/repo-b#3'])
  assert.ok(calls.some(call => pathname(call) === '/repos/octocat/repo-b/issues'))
})

test('load paginates across global /issues pages via Link header and count returns exact total', async () => {
  const { fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    const url = new URL(call.url)
    if (path === '/user') return response({ id: 1, login: 'octocat' })
    if (path === '/user/repos') return response([makeRepo('octocat/demo')])
    if (path === '/issues') {
      const pageNum = Number(url.searchParams.get('page') || 1)
      if (pageNum === 1) {
        return response(
          [
            makeIssue('octocat/demo', 3),
            makeIssue('octocat/demo', 2, { pull_request: {} }),
            makeIssue('octocat/demo', 1),
          ],
          { headers: { link: '<https://api.github.com/issues?page=2>; rel="next"' } },
        )
      }
      return response(
        [makeIssue('octocat/demo', 4)],
        { headers: { link: '<https://api.github.com/issues?page=1>; rel="prev"' } },
      )
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })
  const first = await api.load({ token: TOKEN, pageSize: 2 })
  assert.deepEqual(first.items.map(i => i.id), ['octocat/demo#3', 'octocat/demo#1'])
  assert.equal(first.hasMore, true)
  assert.deepEqual(first.nextCursor, { projectIndex: 0, page: 2, offset: 0, anchorId: 'octocat/demo#1', mode: 'global' })

  const second = await api.load({ token: TOKEN, pageSize: 2, cursor: first.nextCursor })
  assert.deepEqual(second.items.map(i => i.id), ['octocat/demo#4'])
  assert.equal(second.hasMore, false)

  const counted = await api.count({ token: TOKEN })
  assert.equal(counted.total, 3)
  assert.equal(counted.truncated, false)
})

test('detail and repositories validate issueId, fetch single issue/repo, and never leak tokens in errors', async () => {
  const { fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    if (path === '/user') return response({ id: 1, login: 'octocat' })
    if (path === '/repos/octocat/demo/issues/42') {
      return response(makeIssue('octocat/demo', 42, {
        title: 'Detail title',
        body: 'Full markdown body',
        labels: [{ id: 1, name: 'task', color: '0052cc' }],
      }))
    }
    if (path === '/repos/octocat/demo') {
      return response(makeRepo('octocat/demo', { default_branch: 'main' }))
    }
    if (path === '/repos/octocat/forbidden/issues/1') {
      return response(`Secret leak ${TOKEN}`, { status: 403, headers: { 'x-ratelimit-remaining': '0' } })
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })

  const detail = await api.detail({ token: TOKEN, issueId: 'octocat/demo#42' })
  assert.equal(detail.id, 'octocat/demo#42')
  assert.equal(detail.title, 'Detail title')
  assert.equal(detail.description, 'Full markdown body')
  assert.equal(detail.categoryId, 'Task')
  assert.equal(detail.labels[0].name, 'task')

  const repoResult = await api.repositories({ token: TOKEN, issueId: 'octocat/demo#42' })
  assert.equal(repoResult.user.username, 'octocat')
  assert.equal(repoResult.repositories.length, 1)
  assert.equal(repoResult.repositories[0].httpUrl, 'https://github.com/octocat/demo.git')
  assert.equal(repoResult.repositories[0].sshUrl, 'git@github.com:octocat/demo.git')
  assert.equal(repoResult.repositories[0].path, 'demo')
  assert.equal(repoResult.repositories[0].defaultBranch, 'main')

  await assert.rejects(
    () => api.detail({ token: TOKEN, issueId: '../evil/repo#1' }),
    error => error instanceof GitHubError && error.code === 'bad-request',
  )

  await assert.rejects(
    () => api.detail({ token: TOKEN, issueId: 'octocat/forbidden#1' }),
    error => error instanceof GitHubError
      && error.code === 'rate-limited'
      && !error.message.includes(TOKEN),
  )
})

test('listRepositories filters by owner and search with pagination, and repository() validates and fetches one repo', async () => {
  const { fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    if (path === '/user') return response({ id: 1, login: 'octocat', name: 'Octocat' })
    if (path === '/user/repos') {
      return response([
        makeRepo('octocat/alpha', { private: true, language: 'TypeScript', default_branch: 'main', stargazers_count: 12, forks_count: 3, description: 'Alpha app' }),
        makeRepo('octocat/beta', { private: false, language: 'Go', default_branch: 'master', description: 'Beta CLI' }),
        makeRepo('acme-org/gamma', { visibility: 'internal', archived: true, language: 'Rust', description: 'Alpha backend' }),
      ])
    }
    if (path === '/repos/octocat/alpha') {
      return response(makeRepo('octocat/alpha', { private: true, language: 'TypeScript', default_branch: 'main' }))
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })

  const page1 = await api.listRepositories({ token: TOKEN, page: 1, pageSize: 2 })
  assert.deepEqual(page1.organizations.map(o => o.id), ['octocat', 'acme-org'])
  assert.equal(page1.totalCount, 3)
  assert.equal(page1.hasMore, true)
  assert.equal(page1.nextPage, 2)
  assert.deepEqual(page1.items.map(r => r.id), ['octocat/alpha', 'octocat/beta'])
  assert.equal(page1.items[0].visibility, 'private')
  assert.equal(page1.items[0].language, 'TypeScript')
  assert.equal(page1.items[0].starCount, 12)
  assert.equal(page1.items[1].visibility, 'public')

  const filtered = await api.listRepositories({ token: TOKEN, organizationId: 'acme-org', search: 'alpha' })
  assert.equal(filtered.totalCount, 1)
  assert.equal(filtered.hasMore, false)
  assert.equal(filtered.items[0].id, 'acme-org/gamma')
  assert.equal(filtered.items[0].visibility, 'internal')
  assert.equal(filtered.items[0].archived, true)

  const single = await api.repository({ token: TOKEN, repositoryId: 'octocat/alpha' })
  assert.equal(single.user.username, 'octocat')
  assert.equal(single.repository.path, 'alpha')
  assert.equal(single.repository.httpUrl, 'https://github.com/octocat/alpha.git')

  await assert.rejects(
    () => api.repository({ token: TOKEN, repositoryId: '../bad/repo' }),
    error => error instanceof GitHubError && error.code === 'bad-request',
  )
})

test('listPullRequests scans accessible repos, filters by state/search, and pullRequestDetail loads PR stats', async () => {
  const { fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    if (path === '/user') return response({ id: 1, login: 'octocat', name: 'Octocat' })
    if (path === '/user/repos') {
      return response([
        makeRepo('octocat/alpha'),
        makeRepo('acme-org/gamma'),
      ])
    }
    if (path === '/repos/octocat/alpha/pulls') {
      return response([
        {
          number: 12,
          title: 'Add PR viewer',
          body: '## Details\nView PRs',
          state: 'open',
          draft: false,
          head: { ref: 'feat/prs' },
          base: { ref: 'main', repo: makeRepo('octocat/alpha') },
          user: { id: 1, login: 'octocat' },
          requested_reviewers: [{ id: 2, login: 'reviewer1' }],
          assignees: [{ id: 1, login: 'octocat' }],
          labels: [{ id: 5, name: 'enhancement', color: 'a2eeef' }],
          html_url: 'https://github.com/octocat/alpha/pull/12',
          created_at: '2026-11-20T00:00:00Z',
          updated_at: '2026-11-23T12:00:00Z',
          merged_at: null,
        },
        {
          number: 9,
          title: 'Fix login bug',
          body: 'Merged fix',
          state: 'closed',
          draft: false,
          head: { ref: 'fix/login' },
          base: { ref: 'main', repo: makeRepo('octocat/alpha') },
          user: { id: 1, login: 'octocat' },
          requested_reviewers: [],
          assignees: [],
          labels: [],
          html_url: 'https://github.com/octocat/alpha/pull/9',
          created_at: '2026-11-18T00:00:00Z',
          updated_at: '2026-11-19T12:00:00Z',
          merged_at: '2026-11-19T12:00:00Z',
        },
      ])
    }
    if (path === '/repos/acme-org/gamma/pulls') {
      return response([
        {
          number: 3,
          title: 'Abandon experiment',
          body: '',
          state: 'closed',
          draft: true,
          head: { ref: 'exp' },
          base: { ref: 'main', repo: makeRepo('acme-org/gamma') },
          user: { id: 3, login: 'teammate' },
          requested_reviewers: [],
          assignees: [],
          labels: [],
          html_url: 'https://github.com/acme-org/gamma/pull/3',
          created_at: '2026-11-15T00:00:00Z',
          updated_at: '2026-11-22T00:00:00Z',
          merged_at: null,
        },
      ])
    }
    if (path === '/repos/octocat/alpha/pulls/12') {
      return response({
        number: 12,
        title: 'Add PR viewer',
        body: 'Full PR markdown body',
        state: 'open',
        draft: false,
        mergeable: false,
        commits: 4,
        additions: 120,
        deletions: 15,
        changed_files: 6,
        comments: 2,
        review_comments: 3,
        head: { ref: 'feat/prs' },
        base: { ref: 'main', repo: makeRepo('octocat/alpha') },
        user: { id: 1, login: 'octocat' },
        requested_reviewers: [{ id: 2, login: 'reviewer1' }],
        assignees: [],
        labels: [],
        html_url: 'https://github.com/octocat/alpha/pull/12',
        created_at: '2026-11-20T00:00:00Z',
        updated_at: '2026-11-23T12:00:00Z',
        merged_at: null,
      })
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })

  const allPrs = await api.listPullRequests({ token: TOKEN })
  assert.equal(allPrs.totalCount, 3)
  assert.deepEqual(allPrs.items.map(item => item.id), [
    'octocat/alpha#12',
    'acme-org/gamma#3',
    'octocat/alpha#9',
  ])
  assert.equal(allPrs.items[0].state, 'open')
  assert.equal(allPrs.items[1].state, 'closed')
  assert.equal(allPrs.items[2].state, 'merged')

  const mergedOnly = await api.listPullRequests({ token: TOKEN, repositoryId: 'octocat/alpha', state: 'merged' })
  assert.equal(mergedOnly.totalCount, 1)
  assert.equal(mergedOnly.items[0].id, 'octocat/alpha#9')

  const detail = await api.pullRequestDetail({ token: TOKEN, pullRequestId: 'octocat/alpha#12' })
  assert.equal(detail.id, 'octocat/alpha#12')
  assert.equal(detail.hasConflict, true)
  assert.equal(detail.commitsCount, 4)
  assert.equal(detail.additions, 120)
  assert.equal(detail.deletions, 15)
  assert.equal(detail.changedFiles, 6)
  assert.equal(detail.commentsCount, 5)
  assert.equal(detail.sourceBranch, 'feat/prs')
  assert.equal(detail.targetBranch, 'main')
})

test('listPullRequests retries transient fetch failures and skips repos that stay unreachable', async () => {
  let alphaAttempts = 0
  let betaAttempts = 0
  const { fetchImpl } = mockFetch((call) => {
    const path = pathname(call)
    if (path === '/user') return response({ id: 1, login: 'octocat' })
    if (path === '/user/repos') {
      return response([makeRepo('octocat/alpha'), makeRepo('octocat/beta')])
    }
    if (path === '/repos/octocat/alpha/pulls') {
      alphaAttempts += 1
      throw new TypeError('fetch failed')
    }
    if (path === '/repos/octocat/beta/pulls') {
      betaAttempts += 1
      if (betaAttempts === 1) throw new TypeError('fetch failed')
      return response([{
        number: 7,
        title: 'Recovered PR',
        state: 'open',
        head: { ref: 'feat/x' },
        base: { ref: 'main', repo: makeRepo('octocat/beta') },
        user: { id: 1, login: 'octocat' },
        html_url: 'https://github.com/octocat/beta/pull/7',
        created_at: '2026-11-20T00:00:00Z',
        updated_at: '2026-11-23T00:00:00Z',
      }])
    }
    throw new Error(`Unexpected path: ${path}`)
  })

  const api = createGitHubApi({ fetch: fetchImpl })
  const result = await api.listPullRequests({ token: TOKEN })

  assert.equal(alphaAttempts, 3)
  assert.equal(betaAttempts, 2)
  assert.equal(result.totalCount, 1)
  assert.equal(result.items[0].id, 'octocat/beta#7')
})
