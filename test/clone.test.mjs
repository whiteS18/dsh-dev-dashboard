import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createCloneService, defaultProjectBaseDir } from '../src/clone.js'

test('defaultProjectBaseDir points to <homedir>/project', () => {
  assert.equal(defaultProjectBaseDir(), path.join(os.homedir(), 'project'))
})

test('cloneRepositories clones multiple repositories sequentially, passes askpass without leaking token, and skips existing repos', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-test-'))
  const baseDir = path.join(tempRoot, 'project')
  const existingDir = path.join(baseDir, 'repo-existing')
  await mkdir(existingDir, { recursive: true })
  await writeFile(path.join(existingDir, 'README.md'), 'existing')

  const calls = []
  let activeClones = 0
  let maxConcurrentClones = 0

  const execFile = async (cmd, args, options) => {
    assert.equal(cmd, 'git')
    calls.push({ args, env: options?.env })

    if (args[0] === '-C' && args[2] === 'rev-parse') {
      if (args[1] === existingDir) return { stdout: 'true\n', stderr: '' }
      throw new Error('not a git repo')
    }
    if (args[0] === '-C' && args[2] === 'remote') {
      if (args[1] === existingDir) {
        return { stdout: 'https://codeup.aliyun.com/org/repo-existing.git\n', stderr: '' }
      }
      return { stdout: '', stderr: '' }
    }
    if (args.includes('clone')) {
      activeClones += 1
      maxConcurrentClones = Math.max(maxConcurrentClones, activeClones)
      await new Promise(resolve => setTimeout(resolve, 10))
      activeClones -= 1
      assert.equal(JSON.stringify(args).includes('pt-secret-token'), false)
      return { stdout: '', stderr: '' }
    }
    throw new Error(`Unexpected git call: ${args.join(' ')}`)
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      username: 'alice',
      token: 'pt-secret-token',
      repositories: [
        {
          id: '1',
          name: 'repo-existing',
          path: 'repo-existing',
          httpUrl: 'https://codeup.aliyun.com/org/repo-existing.git',
          sshUrl: 'git@codeup.aliyun.com:org/repo-existing.git',
        },
        {
          id: '2',
          name: 'repo-one',
          path: 'repo-one',
          httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
          sshUrl: 'git@codeup.aliyun.com:org/repo-one.git',
        },
        {
          id: '3',
          name: 'repo-two',
          path: 'repo-two',
          httpUrl: 'https://codeup.aliyun.com/org/repo-two.git',
          sshUrl: 'git@codeup.aliyun.com:org/repo-two.git',
        },
      ],
    })

    assert.equal(result.baseDir, baseDir)
    assert.equal(result.empty, false)
    assert.equal(maxConcurrentClones, 1)
    assert.deepEqual(
      result.results.map(item => ({ path: item.path, status: item.status, targetDir: item.targetDir })),
      [
        { path: 'repo-existing', status: 'exists', targetDir: path.join(baseDir, 'repo-existing') },
        { path: 'repo-one', status: 'cloned', targetDir: path.join(baseDir, 'repo-one') },
        { path: 'repo-two', status: 'cloned', targetDir: path.join(baseDir, 'repo-two') },
      ],
    )

    const cloneCalls = calls.filter(call => call.args.includes('clone'))
    assert.equal(cloneCalls.length, 2)
    assert.deepEqual(cloneCalls[0].args, [
      '-c', 'credential.helper=', 'clone', '--',
      'https://codeup.aliyun.com/org/repo-one.git', path.join(baseDir, 'repo-one'),
    ])
    assert.equal(cloneCalls[0].env.GIT_TERMINAL_PROMPT, '0')
    assert.equal(cloneCalls[0].env.DSH_GIT_USERNAME, 'alice')
    assert.equal(cloneCalls[0].env.DSH_GIT_PASSWORD, 'pt-secret-token')
    assert.ok(cloneCalls[0].env.GIT_ASKPASS)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories rejects unsafe paths/URLs, detects directory conflicts, falls back to SSH, and redacts secrets', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-edge-'))
  const baseDir = path.join(tempRoot, 'project')
  const conflictDir = path.join(baseDir, 'conflict-repo')
  await mkdir(conflictDir, { recursive: true })
  await writeFile(path.join(conflictDir, 'file.txt'), 'occupied')

  const execFile = async (_cmd, args) => {
    if (args[0] === '-C' && args[2] === 'rev-parse') {
      throw new Error('not a git repo')
    }
    if (args.includes('clone')) {
      const url = args[args.indexOf('--') + 1]
      if (url.startsWith('https://codeup.aliyun.com/org/ssh-fallback')) {
        const err = new Error('Authentication failed for pt-secret-token')
        err.stderr = 'remote: Invalid credentials pt-secret-token'
        throw err
      }
      if (url.startsWith('git@codeup.aliyun.com:org/ssh-fallback')) {
        return { stdout: '', stderr: '' }
      }
      const err = new Error('fatal: failed with pt-secret-token')
      err.stderr = 'fatal: could not read from remote pt-secret-token'
      throw err
    }
    throw new Error(`Unexpected git call: ${args.join(' ')}`)
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      username: 'alice',
      token: 'pt-secret-token',
      repositories: [
        { name: 'evil', path: '../evil', httpUrl: 'https://codeup.aliyun.com/org/evil.git' },
        { name: 'bad-url', path: 'bad-url', httpUrl: '--upload-pack=evil' },
        { name: 'conflict-repo', path: 'conflict-repo', httpUrl: 'https://codeup.aliyun.com/org/conflict-repo.git' },
        {
          name: 'ssh-fallback',
          path: 'ssh-fallback',
          httpUrl: 'https://codeup.aliyun.com/org/ssh-fallback.git',
          sshUrl: 'git@codeup.aliyun.com:org/ssh-fallback.git',
        },
        {
          name: 'always-fail',
          path: 'always-fail',
          httpUrl: 'https://codeup.aliyun.com/org/always-fail.git',
        },
      ],
    })

    assert.equal(result.results[0].status, 'failed')
    assert.equal(result.results[1].status, 'failed')
    assert.equal(result.results[2].status, 'failed')
    assert.ok(result.results[2].error.includes('已存在'))
    assert.equal(result.results[3].status, 'cloned')
    assert.equal(result.results[3].cloneUrl, 'git@codeup.aliyun.com:org/ssh-fallback.git')
    assert.equal(result.results[4].status, 'failed')
    assert.equal(result.results[4].error.includes('pt-secret-token'), false)
    assert.ok(result.results[4].error.includes('[redacted]'))
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories supplies askpass credentials for GitHub HTTPS repos and isolates platform tokens by host', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-gh-'))
  const baseDir = path.join(tempRoot, 'project')
  const calls = []

  const execFile = async (cmd, args, options) => {
    assert.equal(cmd, 'git')
    calls.push({ args, env: options?.env })
    if (args.includes('clone')) {
      return { stdout: '', stderr: '' }
    }
    throw new Error(`Unexpected git call: ${args.join(' ')}`)
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      username: '',
      token: 'ghp-secret-token',
      platform: 'github',
      repositories: [
        {
          id: '1',
          name: 'demo',
          path: 'demo',
          httpUrl: 'https://github.com/octocat/demo.git',
          sshUrl: 'git@github.com:octocat/demo.git',
        },
        {
          id: '2',
          name: 'foreign',
          path: 'foreign',
          httpUrl: 'https://codeup.aliyun.com/org/foreign.git',
        },
      ],
    })

    assert.equal(result.results.length, 2)
    assert.equal(result.results[0].status, 'cloned')
    assert.equal(result.results[1].status, 'cloned')

    // GitHub repo gets askpass with x-access-token fallback and token
    assert.equal(calls[0].env.DSH_GIT_USERNAME, 'x-access-token')
    assert.equal(calls[0].env.DSH_GIT_PASSWORD, 'ghp-secret-token')
    assert.ok(calls[0].env.GIT_ASKPASS)

    // Non-GitHub host must NOT receive the GitHub token when platform === 'github'
    assert.equal(calls[1].env.DSH_GIT_PASSWORD, undefined)
    assert.equal(calls[1].env.GIT_ASKPASS, undefined)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories checks out the requested branch for fresh clones and existing repos', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-branch-'))
  const baseDir = path.join(tempRoot, 'project')
  const existingDir = path.join(baseDir, 'repo-existing')
  await mkdir(existingDir, { recursive: true })

  const checkouts = []
  const execFile = async (_cmd, args) => {
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'rev-parse') {
        if (args[1] === existingDir) return { stdout: 'true\n', stderr: '' }
        throw new Error('not a git repo')
      }
      if (sub === 'remote') {
        return { stdout: 'https://github.com/octocat/repo-existing.git\n', stderr: '' }
      }
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'checkout') {
        checkouts.push(args.slice(3))
        return { stdout: '', stderr: '' }
      }
    }
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    throw new Error(`Unexpected git call: ${args.join(' ')}`)
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'github',
      branch: 'feat/prs',
      repositories: [
        {
          name: 'repo-existing',
          path: 'repo-existing',
          httpUrl: 'https://github.com/octocat/repo-existing.git',
        },
        {
          name: 'repo-new',
          path: 'repo-new',
          httpUrl: 'https://github.com/octocat/repo-new.git',
          branch: 'feat/repo-new',
        },
      ],
    })

    assert.equal(result.results[0].status, 'exists')
    assert.equal(result.results[0].branch, 'feat/prs')
    assert.equal(result.results[0].branchCheckedOut, true)
    assert.equal(result.results[0].error, '')
    assert.equal(result.results[1].status, 'cloned')
    assert.equal(result.results[1].branch, 'feat/repo-new')
    assert.equal(result.results[1].branchCheckedOut, true)
    assert.deepEqual(checkouts, [
      ['feat/prs'],
      ['feat/repo-new'],
    ])
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories ignores unsafe branch names', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-badbranch-'))
  const baseDir = path.join(tempRoot, 'project')
  const calls = []
  const execFile = async (_cmd, args) => {
    calls.push(args)
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    throw new Error(`Unexpected git call: ${args.join(' ')}`)
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      branch: '---upload-pack=evil',
      repositories: [
        {
          name: 'repo-one',
          path: 'repo-one',
          httpUrl: 'https://github.com/octocat/repo-one.git',
        },
      ],
    })

    assert.equal(result.results[0].status, 'cloned')
    assert.equal(result.results[0].branch, '')
    assert.equal(result.results[0].branchCheckedOut, false)
    assert.equal(calls.some(args => args.includes('checkout') || args.includes('fetch')), false)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories creates a task worktree from the associated branch', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'repo-one')
  const worktreeDir = path.join(baseDir, 'worktrees', 'repo-one', 'feat-TASK-123')
  const worktreeAdds = []

  const execFile = async (_cmd, args) => {
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') {
        if (args.at(-1) === 'refs/remotes/origin/feature/base') return { stdout: '', stderr: '' }
        throw new Error('missing ref')
      }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') {
        return { stdout: ['worktree ' + mainDir, 'HEAD abc123', 'branch refs/heads/main', ''].join(String.fromCharCode(10)), stderr: '' }
      }
      if (sub === 'worktree' && args[3] === 'add') {
        worktreeAdds.push(args)
        return { stdout: '', stderr: '' }
      }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'feat/TASK-123',
      repositories: [{
        name: 'repo-one',
        path: 'repo-one',
        httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
        branch: 'feature/base',
        defaultBranch: 'main',
      }],
    })

    assert.equal(result.results[0].status, 'cloned')
    assert.equal(result.results[0].targetDir, worktreeDir)
    assert.equal(result.results[0].repositoryDir, mainDir)
    assert.equal(result.results[0].branch, 'feat/TASK-123')
    assert.equal(result.results[0].baseBranch, 'feature/base')
    assert.equal(result.results[0].baseRef, 'origin/feature/base')
    assert.equal(result.results[0].branchCheckedOut, true)
    assert.equal(result.results[0].worktree, true)
    assert.equal(result.results[0].worktreeCreated, true)
    assert.equal(result.results[0].worktreeReused, false)
    assert.deepEqual(worktreeAdds, [[
      '-C', mainDir, 'worktree', 'add', '-b', 'feat/TASK-123', '--', worktreeDir, 'origin/feature/base',
    ]])
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories reuses the registered task worktree on repeated start or continue', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-reuse-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'repo-one')
  const worktreeDir = path.join(baseDir, 'worktrees', 'repo-one', 'feat-TASK-123')
  await mkdir(mainDir, { recursive: true })
  await mkdir(worktreeDir, { recursive: true })
  const calls = []

  const execFile = async (_cmd, args) => {
    calls.push(args)
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'rev-parse') return { stdout: 'true\n', stderr: '' }
      if (sub === 'remote') return { stdout: 'https://codeup.aliyun.com/org/repo-one.git\n', stderr: '' }
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') {
        if (args.at(-1) === 'refs/remotes/origin/feature/base') return { stdout: '', stderr: '' }
        throw new Error('missing ref')
      }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') {
        return {
          stdout: [
            'worktree ' + mainDir,
            'HEAD abc123',
            'branch refs/heads/main',
            '',
            'worktree ' + worktreeDir,
            'HEAD def456',
            'branch refs/heads/feat/TASK-123',
            '',
          ].join('\n'),
          stderr: '',
        }
      }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'feat/TASK-123',
      repositories: [{
        name: 'repo-one',
        path: 'repo-one',
        httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
        branch: 'feature/base',
      }],
    })

    assert.equal(result.results[0].status, 'exists')
    assert.equal(result.results[0].targetDir, worktreeDir)
    assert.equal(result.results[0].worktreeReused, true)
    assert.equal(result.results[0].worktreeCreated, false)
    assert.equal(result.results[0].branchCheckedOut, true)
    assert.equal(calls.some(args => args[2] === 'worktree' && args[3] === 'add'), false)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories reuses an existing task branch without resetting it', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-existing-branch-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'repo-one')
  const worktreeDir = path.join(baseDir, 'worktrees', 'repo-one', 'feat-TASK-123')
  await mkdir(mainDir, { recursive: true })
  const worktreeAdds = []

  const execFile = async (_cmd, args) => {
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'rev-parse') return { stdout: 'true\n', stderr: '' }
      if (sub === 'remote') return { stdout: 'https://codeup.aliyun.com/org/repo-one.git\n', stderr: '' }
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') {
        if (args.at(-1) === 'refs/heads/feat/TASK-123') return { stdout: '', stderr: '' }
        throw new Error('missing ref')
      }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') {
        return { stdout: ['worktree ' + mainDir, 'HEAD abc123', 'branch refs/heads/main', ''].join(String.fromCharCode(10)), stderr: '' }
      }
      if (sub === 'worktree' && args[3] === 'add') {
        worktreeAdds.push(args)
        return { stdout: '', stderr: '' }
      }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'feat/TASK-123',
      repositories: [{
        name: 'repo-one',
        path: 'repo-one',
        httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
        branch: 'feature/base',
      }],
    })

    assert.equal(result.results[0].status, 'exists')
    assert.equal(result.results[0].worktreeCreated, true)
    assert.deepEqual(worktreeAdds, [[
      '-C', mainDir, 'worktree', 'add', '--', worktreeDir, 'feat/TASK-123',
    ]])
    assert.equal(worktreeAdds[0].includes('-b'), false)
    assert.equal(worktreeAdds[0].includes('origin/feature/base'), false)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories falls back to the repository default branch and encodes composite task IDs', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-default-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'demo')
  const taskBranch = 'octocat/demo#42'
  const worktreeDir = path.join(baseDir, 'worktrees', 'demo', 'octocat-demo%2342')
  const worktreeAdds = []

  const execFile = async (_cmd, args) => {
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') {
        if (args.at(-1) === 'refs/remotes/origin/main') return { stdout: '', stderr: '' }
        throw new Error('missing ref')
      }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'add') {
        worktreeAdds.push(args)
        return { stdout: '', stderr: '' }
      }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'github',
      worktreeBranch: taskBranch,
      repositories: [{
        name: 'demo',
        path: 'demo',
        httpUrl: 'https://github.com/octocat/demo.git',
        defaultBranch: 'main',
      }],
    })

    assert.equal(result.results[0].status, 'cloned')
    assert.equal(result.results[0].targetDir, worktreeDir)
    assert.equal(result.results[0].branch, taskBranch)
    assert.equal(result.results[0].baseBranch, 'main')
    assert.deepEqual(worktreeAdds, [[
      '-C', mainDir, 'worktree', 'add', '-b', taskBranch, '--', worktreeDir, 'origin/main',
    ]])
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories fails clearly when the task branch is checked out in the main clone', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-main-branch-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'repo-one')
  await mkdir(path.join(mainDir, '.git'), { recursive: true })
  await writeFile(path.join(mainDir, '.git', 'HEAD'), 'ref: refs/heads/feat/TASK-123\n')
  await writeFile(path.join(mainDir, '.git', 'config'), '[remote "origin"]\nurl = https://codeup.aliyun.com/org/repo-one.git\n')

  const execFile = async (_cmd, args) => {
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'rev-parse') return { stdout: 'true\n', stderr: '' }
      if (sub === 'remote') return { stdout: 'https://codeup.aliyun.com/org/repo-one.git\n', stderr: '' }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') {
        return { stdout: `worktree ${mainDir}\nbranch refs/heads/feat/TASK-123\n\n`, stderr: '' }
      }
      if (sub === 'worktree' && args[3] === 'add') throw new Error('must not add another worktree')
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'feat/TASK-123',
      repositories: [{ name: 'repo-one', path: 'repo-one', httpUrl: 'https://codeup.aliyun.com/org/repo-one.git' }],
    })
    assert.equal(result.results[0].status, 'failed')
    assert.match(result.results[0].error, /主仓库目录占用/)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories resumes an existing remote task branch before using the associated base', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-remote-task-'))
  const baseDir = path.join(tempRoot, 'project')
  const mainDir = path.join(baseDir, 'repo-one')
  const worktreeDir = path.join(baseDir, 'worktrees', 'repo-one', 'bug-TASK-123')
  const worktreeAdds = []

  const execFile = async (_cmd, args) => {
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') {
        if (args.at(-1) === 'refs/remotes/origin/bug/TASK-123') return { stdout: '', stderr: '' }
        throw new Error('missing ref')
      }
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'add') {
        worktreeAdds.push(args)
        return { stdout: '', stderr: '' }
      }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'bug/TASK-123',
      repositories: [{
        name: 'repo-one',
        path: 'repo-one',
        httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
        branch: 'feature/base',
      }],
    })

    assert.equal(result.results[0].status, 'cloned')
    assert.equal(result.results[0].worktreeCreated, true)
    assert.deepEqual(worktreeAdds, [[
      '-C', mainDir, 'worktree', 'add', '-b', 'bug/TASK-123', '--', worktreeDir, 'origin/bug/TASK-123',
    ]])
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})

test('cloneRepositories fails instead of using another branch when the associated base branch is missing', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'dsh-clone-worktree-missing-base-'))
  const baseDir = path.join(tempRoot, 'project')
  const calls = []

  const execFile = async (_cmd, args) => {
    calls.push(args)
    if (args.includes('clone')) return { stdout: '', stderr: '' }
    if (args[0] === '-C') {
      const sub = args[2]
      if (sub === 'fetch') return { stdout: '', stderr: '' }
      if (sub === 'show-ref') throw new Error('missing ref')
      if (sub === 'worktree' && args[3] === 'prune') return { stdout: '', stderr: '' }
      if (sub === 'worktree' && args[3] === 'list') return { stdout: '', stderr: '' }
    }
    throw new Error('Unexpected git call: ' + args.join(' '))
  }

  try {
    const service = createCloneService({ execFile, baseDir })
    const result = await service.cloneRepositories({
      platform: 'codeup',
      worktreeBranch: 'TASK-404',
      repositories: [{
        name: 'repo-one',
        path: 'repo-one',
        httpUrl: 'https://codeup.aliyun.com/org/repo-one.git',
        branch: 'feature/missing',
      }],
    })

    assert.equal(result.results[0].status, 'failed')
    assert.equal(result.results[0].branch, 'TASK-404')
    assert.equal(result.results[0].branchCheckedOut, false)
    assert.ok(result.results[0].error.includes('feature/missing'))
    assert.equal(calls.some(args => args[2] === 'worktree' && args[3] === 'add'), false)
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})
