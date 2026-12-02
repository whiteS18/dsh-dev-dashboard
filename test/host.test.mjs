import test from 'node:test'
import assert from 'node:assert/strict'
import { CodeupError } from '../src/codeup.js'
import { GitHubError } from '../src/github.js'
import { apply as applyPlugin } from '../src/index.js'
import { registerIssueRpc, RPC_CHANNEL } from '../src/issue-rpc.js'

const ACCOUNT = { id: 'account-1', platform: 'codeup', username: 'tester' }
const TOKEN = 'pt-host-test-secret'
const REF = 'DSH_GIT_WORKBENCH_ACCOUNT_1'

/** Drive the registered prefix-route handler with a fake node:http exchange. */
function exchange(handler, { endpoint = 'load', payload = {}, method = 'POST', mediaType = 'application/json', body } = {}) {
  return new Promise((resolve, reject) => {
    const text = body ?? JSON.stringify({
      type: 'client-request', rpcId: 'rpc-1', method: endpoint, payload,
    })
    const listeners = new Map()
    const on = (map, event, fn) => map.set(event, [...(map.get(event) ?? []), fn])
    const req = {
      method,
      url: `${RPC_CHANNEL}/${endpoint}`,
      headers: { 'content-type': mediaType },
      on(event, fn) { on(listeners, event, fn); return this },
    }
    const resListeners = new Map()
    const res = {
      writableEnded: false, headersSent: false, status: 200, headers: {}, body: '',
      writeHead(status, headers) {
        this.status = status
        this.headers = headers
        this.headersSent = true
        return this
      },
      end(text = '') {
        this.body = text
        this.writableEnded = true
        let parsed
        try { parsed = JSON.parse(text) } catch { parsed = text }
        resolve({ status: this.status, body: parsed })
      },
      on(event, fn) { on(resListeners, event, fn); return this },
    }
    Promise.resolve(handler(req, res)).catch(reject)
    queueMicrotask(() => {
      for (const fn of listeners.get('data') ?? []) fn(Buffer.from(text))
      for (const fn of listeners.get('end') ?? []) fn()
    })
  })
}

function setup({
  config = { accounts: [ACCOUNT] },
  token = TOKEN,
  api,
  cloneService,
  credentialsAvailable = true,
  connectionAvailable = true,
  webServerAvailable = true,
} = {}) {
  const injections = []
  const effects = []
  const routes = []
  const resolvedRefs = []
  const webServer = { register(route) { routes.push(route); return () => {} } }
  const connection = {
    admit() {
      if (!connectionAvailable) return { rejection: 401 }
      return { peer: { id: 'peer-1' } }
    },
  }
  const credentialsService = {
    async resolve(ref) { resolvedRefs.push(ref); return token ? { value: token, source: 'test' } : undefined },
  }
  const get = (name) => {
    if (name === 'connection') return connection
    if (name === 'webServer') return webServerAvailable ? webServer : undefined
    if (name === 'credentials') return credentialsAvailable ? credentialsService : undefined
    return undefined
  }
  const ctx = {
    get,
    inject(names, callback) {
      injections.push(names)
      callback({ get, effect(setupEffect) { effects.push(setupEffect()); return () => {} } })
    },
  }
  registerIssueRpc(ctx, config, api, cloneService)
  assert.deepEqual(injections, [['connection', 'webServer']])
  assert.equal(effects.length, 1)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].kind, 'prefix')
  assert.equal(routes[0].path, RPC_CHANNEL)
  return {
    call: (endpoint, payload) => exchange(routes[0].handler, { endpoint, payload })
      .then(response => response.body.result),
    exchange: options => exchange(routes[0].handler, options),
    resolvedRefs,
    routes,
  }
}

test('load resolves the current account token and forwards bounded filters without returning credentials', async () => {
  let received
  const { call, resolvedRefs } = setup({
    config: { accounts: { get: () => [ACCOUNT] } },
    api: {
      async load(input) { received = input; return { items: [{ id: 'issue-1', title: 'Test issue' }] } },
      async detail() { throw new Error('unexpected detail call') },
    },
  })
  const result = await call('load', {
    accountId: ACCOUNT.id, organizationId: 'org-1', projectId: 'project-1', scope: 'assigned',
  })
  assert.equal(result.ok, true)
  assert.deepEqual(resolvedRefs, [REF])
  assert.equal(received.token, TOKEN)
  assert.equal(received.organizationId, 'org-1')
  assert.equal(received.projectId, 'project-1')
  assert.equal(received.scope, 'assigned')
  assert.ok(received.signal instanceof AbortSignal)
  assert.equal(JSON.stringify(result).includes(TOKEN), false)
})

test('detail validates IDs and returns the normalized detail result', async () => {
  let received
  const { call } = setup({
    api: {
      async load() { throw new Error('unexpected load call') },
      async detail(input) { received = input; return { id: input.issueId, description: 'Details' } },
    },
  })
  const result = await call('detail', { accountId: ACCOUNT.id, organizationId: 'org-1', issueId: 'issue-1' })
  assert.equal(result.ok, true)
  assert.equal(result.value.description, 'Details')
  assert.equal(received.organizationId, 'org-1')
  assert.equal(received.issueId, 'issue-1')
  assert.equal(received.token, TOKEN)
  assert.equal(JSON.stringify(result).includes(TOKEN), false)
})

test('rejects unknown, unsupported-platform, malformed, and missing-token requests', async () => {
  const otherAccount = { ...ACCOUNT, platform: 'gitlab' }
  const forbidden = setup({
    config: { accounts: [otherAccount] },
    api: { load() { throw new Error('must not load') }, detail() { throw new Error('must not load detail') } },
  })
  const result = await forbidden.call('load', { accountId: ACCOUNT.id })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'account-not-found')
  assert.equal(forbidden.resolvedRefs.length, 0)

  const missing = setup({ token: '', api: { async load() { return {} }, async detail() { return {} } } })
  const missingResult = await missing.call('load', { accountId: ACCOUNT.id })
  assert.equal(missingResult.error.code, 'missing-token')

  const malformed = setup({ api: { async load() { return {} }, async detail() { return {} } } })
  const malformedResult = await malformed.call('load', { accountId: ACCOUNT.id, organizationId: 42 })
  assert.equal(malformedResult.error.code, 'bad-request')
})

test('declares webServer as a hard dependency so the channel always mounts a named HTTP route', () => {
  const injections = []
  registerIssueRpc({ get: () => undefined, inject(names) { injections.push(names) } }, { accounts: [ACCOUNT] }, {
    async load() { throw new Error('must not load') },
    async detail() { throw new Error('must not load detail') },
  })
  assert.deepEqual(injections, [['connection', 'webServer']])
})

test('mounts no route when webServer is unavailable (the old HTTP 405 failure mode)', () => {
  const effects = []
  const connection = { admit: () => ({ peer: {} }) }
  const get = name => name === 'connection' ? connection : undefined
  const ctx = {
    get,
    inject(_names, callback) {
      callback({ get, effect(setup) { effects.push(setup()); return () => {} } })
    },
  }
  registerIssueRpc(ctx, { accounts: [ACCOUNT] }, {
    async load() { return {} }, async detail() { return {} },
  })
  assert.equal(effects.length, 0)
})

test('registers the channel even when credentials is absent, and reports a clear RPC error', async () => {
  const { call, resolvedRefs } = setup({
    credentialsAvailable: false,
    api: {
      async load() { throw new Error('must not call the API without credentials') },
      async detail() { throw new Error('must not call the API without credentials') },
    },
  })
  const result = await call('load', { accountId: ACCOUNT.id })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'credentials-unavailable')
  assert.equal(resolvedRefs.length, 0)
})

test('rejects unauthenticated, non-POST, non-JSON, and mismatched requests before dispatch', async () => {
  const unauthorized = setup({ connectionAvailable: false, api: { async load() { return {} }, async detail() { return {} } } })
  const denied = await unauthorized.exchange({ endpoint: 'load' })
  assert.equal(denied.status, 401)

  const { exchange: send } = setup({ api: { async load() { return {} }, async detail() { return {} } } })
  assert.equal((await send({ endpoint: 'load', method: 'GET' })).status, 404)
  assert.equal((await send({ endpoint: 'load', mediaType: 'text/plain' })).status, 415)
  const mismatched = await send({ endpoint: 'load', payload: {}, body: JSON.stringify({ type: 'client-request', rpcId: 'r', method: 'detail', payload: {} }) })
  assert.equal(mismatched.body.result.error.code, 'gateway/bad-request')
})

test('RPC failures expose only stable errors and status, never token-bearing error details', async () => {
  const { call } = setup({
    api: {
      async load() {
        throw new CodeupError('permission-denied', `Denied: ${TOKEN}`, {
          status: 403,
          raw: TOKEN,
          headers: { 'x-yunxiao-token': TOKEN },
        })
      },
      async detail() { throw new Error(`Unexpected ${TOKEN}`) },
    },
  })
  const result = await call('load', { accountId: ACCOUNT.id })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'permission-denied')
  assert.equal(result.error.message.includes(TOKEN), false)
  assert.deepEqual(result.error.details, { status: 403 })
  assert.equal(JSON.stringify(result).includes('x-yunxiao-token'), false)

  const detailResult = await call('detail', { accountId: ACCOUNT.id, organizationId: 'org-1', issueId: 'issue-1' })
  assert.equal(detailResult.ok, false)
  assert.equal(detailResult.error.code, 'internal')
  assert.equal(detailResult.error.message.includes(TOKEN), false)
  assert.deepEqual(detailResult.error.details, {})
})

test('load validates and forwards pageSize and cursor with a default pageSize of 20', async () => {
  let received
  const { call } = setup({
    api: {
      async load(input) { received = input; return { items: [], hasMore: false, nextCursor: null } },
      async detail() { throw new Error('unexpected detail call') },
    },
  })

  const defaultResult = await call('load', { accountId: ACCOUNT.id, organizationId: 'org-1' })
  assert.equal(defaultResult.ok, true)
  assert.equal(received.pageSize, 20)
  assert.equal(received.cursor, null)

  const cursor = { projectIndex: 1, page: 2, offset: 5, anchorId: 'issue-5' }
  const pagedResult = await call('load', {
    accountId: ACCOUNT.id,
    organizationId: 'org-1',
    pageSize: 20,
    cursor,
  })
  assert.equal(pagedResult.ok, true)
  assert.equal(received.pageSize, 20)
  assert.deepEqual(received.cursor, cursor)

  for (const badPayload of [
    { accountId: ACCOUNT.id, pageSize: 0 },
    { accountId: ACCOUNT.id, pageSize: 201 },
    { accountId: ACCOUNT.id, pageSize: '20' },
    { accountId: ACCOUNT.id, cursor: 'bad' },
    { accountId: ACCOUNT.id, cursor: { projectIndex: -1, page: 1, offset: 0 } },
    { accountId: ACCOUNT.id, cursor: { projectIndex: 0, page: 0, offset: 0 } },
  ]) {
    const badResult = await call('load', badPayload)
    assert.equal(badResult.ok, false)
    assert.equal(badResult.error.code, 'bad-request')
  }
})

test('count resolves the account token and forwards filters to api.count', async () => {
  let received
  const { call, resolvedRefs } = setup({
    api: {
      async load() { throw new Error('unexpected load call') },
      async count(input) { received = input; return { total: 42, assigned: 30, participant: 15, truncated: false } },
      async detail() { throw new Error('unexpected detail call') },
    },
  })
  const result = await call('count', {
    accountId: ACCOUNT.id, organizationId: 'org-1', projectId: 'project-1', scope: 'all',
  })
  assert.equal(result.ok, true)
  assert.equal(result.value.total, 42)
  assert.deepEqual(resolvedRefs, [REF])
  assert.equal(received.token, TOKEN)
  assert.equal(received.organizationId, 'org-1')
  assert.equal(received.projectId, 'project-1')
  assert.equal(received.scope, 'all')
  assert.ok(received.signal instanceof AbortSignal)
  assert.equal(JSON.stringify(result).includes(TOKEN), false)
})

test('apply hides the auto-generated settings form and registers issue RPC', () => {
  const configured = []
  const injections = []
  const fiber = { uid: 'fiber-1' }
  const ctx = {
    fiber,
    get: () => undefined,
    inject(names, callback) {
      injections.push(names)
      if (names[0] === 'settings') {
        callback({
          settings: {
            configure(presentation, owner) {
              configured.push({ presentation, owner })
              return () => {}
            },
          },
          effect(setup) { return setup() },
        })
      }
    },
  }
  applyPlugin(ctx, {})
  assert.deepEqual(configured, [{ presentation: { auto: false }, owner: fiber }])
  assert.deepEqual(injections, [['settings'], ['connection', 'webServer']])
})

test('cloneRepos resolves task repositories, clones sequentially, and handles empty repositories', async () => {
  let receivedRepoQuery
  let receivedCloneInput
  const { call } = setup({
    api: {
      async load() { return {} },
      async detail() { return {} },
      async repositories(input) {
        receivedRepoQuery = input
        if (input.issueId === 'issue-empty') {
          return { user: { username: 'git-user' }, repositories: [] }
        }
        return {
          user: { username: 'git-user' },
          repositories: [
            { id: '1', name: 'repo-a', path: 'repo-a', httpUrl: 'https://codeup.aliyun.com/org/repo-a.git' },
            { id: '2', name: 'repo-b', path: 'repo-b', httpUrl: 'https://codeup.aliyun.com/org/repo-b.git' },
          ],
        }
      },
    },
    cloneService: {
      baseDir: () => '/Users/tester/project',
      async cloneRepositories(input) {
        receivedCloneInput = input
        return {
          baseDir: '/Users/tester/project',
          empty: false,
          results: input.repositories.map(repo => ({
            name: repo.name,
            path: repo.path,
            targetDir: `/Users/tester/project/${repo.path}`,
            cloneUrl: repo.httpUrl,
            status: 'cloned',
            error: '',
          })),
        }
      },
    },
  })

  const emptyResult = await call('cloneRepos', { accountId: ACCOUNT.id, organizationId: 'org-1', issueId: 'issue-empty' })
  assert.equal(emptyResult.ok, true)
  assert.equal(emptyResult.value.empty, true)
  assert.deepEqual(emptyResult.value.results, [])
  assert.equal(receivedCloneInput, undefined)

  const clonedResult = await call('cloneRepos', { accountId: ACCOUNT.id, organizationId: 'org-1', issueId: 'issue-1', worktreeBranch: 'PROJ-1' })
  assert.equal(clonedResult.ok, true)
  assert.equal(receivedRepoQuery.token, TOKEN)
  assert.equal(receivedCloneInput.token, TOKEN)
  assert.equal(receivedCloneInput.username, 'git-user')
  assert.equal(receivedCloneInput.worktreeBranch, 'PROJ-1')
  assert.equal(clonedResult.value.results.length, 2)
  assert.equal(JSON.stringify(clonedResult).includes(TOKEN), false)
})

test('routes GitHub accounts to the GitHub API for load, detail, cloneRepos, and redacts GitHubError tokens', async () => {
  const ghAccount = { id: 'gh-account-1', platform: 'github', username: 'octocat' }
  let receivedLoad
  let receivedDetail
  let receivedClone
  const { call, resolvedRefs } = setup({
    config: { accounts: [ghAccount] },
    token: 'ghp-secret-host-token',
    api: {
      codeup: {
        async load() { throw new Error('must not call codeup for github account') },
      },
      github: {
        async load(input) {
          receivedLoad = input
          return { items: [{ id: 'octocat/demo#1', title: 'GH Issue' }] }
        },
        async detail(input) {
          receivedDetail = input
          if (input.issueId === 'octocat/demo#403') {
            throw new GitHubError('permission-denied', 'Denied ghp-secret-host-token', { status: 403 })
          }
          return { id: input.issueId, title: 'GH Detail' }
        },
        async repositories(input) {
          return {
            user: { username: 'octocat' },
            repositories: [{ id: '1', name: 'demo', path: 'demo', httpUrl: 'https://github.com/octocat/demo.git' }],
          }
        },
      },
    },
    cloneService: {
      baseDir: () => '/Users/tester/project',
      async cloneRepositories(input) {
        receivedClone = input
        return {
          baseDir: '/Users/tester/project',
          empty: false,
          results: [{ name: 'demo', path: 'demo', targetDir: '/Users/tester/project/demo', status: 'cloned', error: '' }],
        }
      },
    },
  })

  const loadRes = await call('load', { accountId: ghAccount.id, cursor: { projectIndex: 0, page: 2, offset: 0, anchorId: 'octocat/demo#1', mode: 'repos' } })
  assert.equal(loadRes.ok, true)
  assert.deepEqual(resolvedRefs, ['DSH_GIT_WORKBENCH_GH_ACCOUNT_1'])
  assert.equal(receivedLoad.cursor.mode, 'repos')

  // GitHub detail does not require organizationId
  const detailRes = await call('detail', { accountId: ghAccount.id, issueId: 'octocat/demo#1' })
  assert.equal(detailRes.ok, true)
  assert.equal(receivedDetail.issueId, 'octocat/demo#1')

  const errorRes = await call('detail', { accountId: ghAccount.id, issueId: 'octocat/demo#403' })
  assert.equal(errorRes.ok, false)
  assert.equal(errorRes.error.code, 'permission-denied')
  assert.deepEqual(errorRes.error.details, { status: 403 })
  assert.equal(errorRes.error.message.includes('ghp-secret-host-token'), false)

  const cloneRes = await call('cloneRepos', { accountId: ghAccount.id, issueId: 'octocat/demo#1' })
  assert.equal(cloneRes.ok, true)
  assert.equal(receivedClone.platform, 'github')
  assert.equal(receivedClone.username, 'octocat')
  assert.equal(receivedClone.worktreeBranch, 'octocat/demo#1')
})

test('listRepos and cloneRepo forward bounded params and clone a single repository safely', async () => {
  const ghAccount = { id: 'gh-repo-acc', platform: 'github', username: 'octocat' }
  let receivedList
  let receivedRepo
  let receivedClone
  const { call } = setup({
    config: { accounts: [ACCOUNT, ghAccount] },
    api: {
      codeup: {
        async listRepositories(input) {
          receivedList = input
          return {
            selectedOrganizationId: 'org-1',
            organizations: [{ id: 'org-1', name: 'Org 1' }],
            items: [{ id: '101', name: 'backend', path: 'backend', fullName: 'org-1/backend' }],
            totalCount: 1,
            page: 1,
            hasMore: false,
            nextPage: null,
          }
        },
        async repository(input) {
          receivedRepo = input
          return {
            user: { username: 'codeup-user' },
            repository: { id: '101', name: 'backend', path: 'backend', httpUrl: 'https://codeup.aliyun.com/org-1/backend.git' },
          }
        },
      },
      github: {
        async listRepositories(input) {
          receivedList = input
          return {
            selectedOrganizationId: 'all',
            organizations: [{ id: 'octocat', name: 'octocat' }],
            items: [{ id: 'octocat/demo', name: 'demo', path: 'demo', fullName: 'octocat/demo' }],
            totalCount: 1,
            page: 1,
            hasMore: false,
            nextPage: null,
          }
        },
        async repository(input) {
          receivedRepo = input
          return {
            user: { username: 'octocat' },
            repository: { id: 'octocat/demo', name: 'demo', path: 'demo', httpUrl: 'https://github.com/octocat/demo.git' },
          }
        },
      },
    },
    cloneService: {
      baseDir: () => '/Users/tester/project',
      async cloneRepositories(input) {
        receivedClone = input
        return {
          baseDir: '/Users/tester/project',
          empty: false,
          results: input.repositories.map(repo => ({
            name: repo.name,
            path: repo.path,
            targetDir: `/Users/tester/project/${repo.path}`,
            cloneUrl: repo.httpUrl,
            status: 'cloned',
            error: '',
          })),
        }
      },
    },
  })

  const codeupList = await call('listRepos', { accountId: ACCOUNT.id, organizationId: 'org-1', search: 'back', page: 1, pageSize: 20 })
  assert.equal(codeupList.ok, true)
  assert.equal(receivedList.token, TOKEN)
  assert.equal(receivedList.search, 'back')
  assert.equal(codeupList.value.items[0].id, '101')

  // Codeup cloneRepo requires organizationId
  const missingOrg = await call('cloneRepo', { accountId: ACCOUNT.id, repositoryId: '101' })
  assert.equal(missingOrg.ok, false)
  assert.equal(missingOrg.error.code, 'bad-request')

  const codeupClone = await call('cloneRepo', { accountId: ACCOUNT.id, organizationId: 'org-1', repositoryId: '101' })
  assert.equal(codeupClone.ok, true)
  assert.equal(receivedRepo.repositoryId, '101')
  assert.equal(receivedClone.platform, 'codeup')
  assert.equal(receivedClone.username, 'codeup-user')
  assert.equal(codeupClone.value.results[0].targetDir, '/Users/tester/project/backend')

  // GitHub cloneRepo does not require organizationId
  const ghClone = await call('cloneRepo', { accountId: ghAccount.id, repositoryId: 'octocat/demo' })
  assert.equal(ghClone.ok, true)
  assert.equal(receivedRepo.repositoryId, 'octocat/demo')
  assert.equal(receivedClone.platform, 'github')
  assert.equal(ghClone.value.results[0].targetDir, '/Users/tester/project/demo')
  assert.equal(JSON.stringify(ghClone).includes(TOKEN), false)
})

test('listPrs and prDetail forward bounded params for both Codeup and GitHub accounts', async () => {
  const ghAccount = { id: 'gh-pr-acc', platform: 'github', username: 'octocat' }
  let receivedList
  let receivedDetail
  const { call } = setup({
    config: { accounts: [ACCOUNT, ghAccount] },
    api: {
      codeup: {
        async listPullRequests(input) {
          receivedList = input
          return {
            selectedOrganizationId: 'org-1',
            organizations: [{ id: 'org-1', name: 'Org 1' }],
            repositories: [{ id: '101', name: 'org-1/backend' }],
            items: [{ id: '101#7', title: 'MR 7', state: 'open' }],
            totalCount: 1,
            page: 1,
            hasMore: false,
            nextPage: null,
          }
        },
        async pullRequestDetail(input) {
          receivedDetail = input
          return { id: input.pullRequestId, title: 'MR 7', description: 'Codeup MR detail' }
        },
      },
      github: {
        async listPullRequests(input) {
          receivedList = input
          return {
            selectedOrganizationId: 'all',
            organizations: [{ id: 'octocat', name: 'octocat' }],
            repositories: [{ id: 'octocat/demo', name: 'octocat/demo' }],
            items: [{ id: 'octocat/demo#12', title: 'PR 12', state: 'open' }],
            totalCount: 1,
            page: 1,
            hasMore: false,
            nextPage: null,
          }
        },
        async pullRequestDetail(input) {
          receivedDetail = input
          return { id: input.pullRequestId, title: 'PR 12', description: 'GitHub PR detail' }
        },
      },
    },
  })

  const cuList = await call('listPrs', { accountId: ACCOUNT.id, organizationId: 'org-1', repositoryId: '101', state: 'open', search: 'fix' })
  assert.equal(cuList.ok, true)
  assert.equal(receivedList.token, TOKEN)
  assert.equal(receivedList.state, 'open')
  assert.equal(receivedList.repositoryId, '101')
  assert.equal(cuList.value.items[0].id, '101#7')

  // Codeup prDetail requires organizationId
  const missingOrg = await call('prDetail', { accountId: ACCOUNT.id, pullRequestId: '101#7' })
  assert.equal(missingOrg.ok, false)
  assert.equal(missingOrg.error.code, 'bad-request')

  const cuDetail = await call('prDetail', { accountId: ACCOUNT.id, organizationId: 'org-1', pullRequestId: '101#7' })
  assert.equal(cuDetail.ok, true)
  assert.equal(receivedDetail.pullRequestId, '101#7')

  // GitHub prDetail does not require organizationId
  const ghList = await call('listPrs', { accountId: ghAccount.id, state: 'merged' })
  assert.equal(ghList.ok, true)
  assert.equal(receivedList.state, 'merged')

  const ghDetail = await call('prDetail', { accountId: ghAccount.id, pullRequestId: 'octocat/demo#12' })
  assert.equal(ghDetail.ok, true)
  assert.equal(ghDetail.value.description, 'GitHub PR detail')
  assert.equal(JSON.stringify(ghDetail).includes(TOKEN), false)
})
