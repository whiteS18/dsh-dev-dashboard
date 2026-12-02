import { execFile as execFileCb } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFileCb)
const CLONE_TIMEOUT_MS = 5 * 60 * 1000
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024

export function defaultProjectBaseDir() {
  return path.join(os.homedir(), 'project')
}

function sanitizeDirSegment(value) {
  if (typeof value !== 'string') return ''
  const cleaned = value.trim().replace(/\.git$/i, '')
  if (!cleaned || cleaned === '.' || cleaned === '..') return ''
  if (/[\\/\0\r\n]/.test(cleaned) || cleaned.startsWith('-')) return ''
  return cleaned
}

function isSafeCloneUrl(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || /[\s\r\n\0]/.test(trimmed) || trimmed.startsWith('-')) return false
  if (/^(https?|ssh):\/\/.+/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      return Boolean(parsed.hostname)
    } catch {
      return false
    }
  }
  return /^[A-Za-z0-9._-]+@[A-Za-z0-9._-]+:[^\s]+$/.test(trimmed)
}

function isSshUrl(value) {
  const trimmed = String(value || '').trim()
  return /^ssh:\/\//i.test(trimmed) || /^[A-Za-z0-9._-]+@/.test(trimmed)
}

function shouldSupplyTokenForUrl(value, platform = '') {
  if (!/^https?:\/\//i.test(String(value || '').trim())) return false
  try {
    const host = new URL(value.trim()).hostname.toLowerCase()
    const isCodeupHost = host === 'codeup.aliyun.com' || host.endsWith('.aliyun.com') || host.endsWith('.aliyuncs.com')
    const isGitHubHost = host === 'github.com'
    if (platform === 'codeup') return isCodeupHost
    if (platform === 'github') return isGitHubHost
    return isCodeupHost || isGitHubHost
  } catch {
    return false
  }
}

function normalizeCloneIdentity(rawUrl) {
  const trimmed = String(rawUrl || '').trim()
  if (!trimmed) return ''
  const scpMatch = /^[A-Za-z0-9._-]+@([A-Za-z0-9._-]+):(.+)$/.exec(trimmed)
  if (scpMatch) {
    const host = scpMatch[1].toLowerCase()
    const repoPath = scpMatch[2].replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '').toLowerCase()
    return `${host}/${repoPath}`
  }
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase()
    const repoPath = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '').toLowerCase()
    return `${host}/${repoPath}`
  } catch {
    return trimmed.replace(/\.git$/i, '').toLowerCase()
  }
}

function sanitizeBranch(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed || trimmed === '.' || trimmed === '..' || trimmed === '@') return ''
  if (trimmed.startsWith('-') || trimmed.startsWith('/') || trimmed.endsWith('/') || trimmed.endsWith('.')) return ''
  if (/[\x00-\x20\x7f ~^:?*[\]\\]/.test(trimmed) || trimmed.includes('..') || trimmed.includes('@{')) return ''
  if (trimmed.split('/').some(part => !part || part.startsWith('.') || part.endsWith('.lock'))) return ''
  return trimmed
}

/**
 * Convert a branch name into one stable, Windows-safe directory segment
 * following the workspace convention (`/` -> `-`, e.g. `feat/EWUX-3804` -> `feat-EWUX-3804`).
 */
function encodeWorktreePathSegment(value) {
  const input = String(value || '')
  if (!input) return ''
  let encoded = ''
  for (const byte of Buffer.from(input, 'utf8')) {
    const char = String.fromCharCode(byte)
    if (char === '/') {
      encoded += '-'
      continue
    }
    const safe = (byte >= 0x30 && byte <= 0x39)
      || (byte >= 0x41 && byte <= 0x5a)
      || (byte >= 0x61 && byte <= 0x7a)
      || char === '.'
      || char === '_'
      || char === '-'
    encoded += safe ? char : `%${byte.toString(16).toUpperCase().padStart(2, '0')}`
  }
  if (!encoded || encoded === '.' || encoded === '..') return ''
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(encoded)) {
    const first = encoded.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')
    return `%${first}${encoded.slice(1)}`
  }
  return encoded
}

function parseWorktreeList(output) {
  const entries = []
  let current = null
  const flush = () => {
    if (current?.dir) entries.push(current)
    current = null
  }
  for (const line of String(output || '').split(/\r?\n/)) {
    if (!line) {
      flush()
      continue
    }
    if (line.startsWith('worktree ')) {
      flush()
      current = { dir: line.slice('worktree '.length), head: '', branch: '' }
      continue
    }
    if (!current) continue
    if (line.startsWith('HEAD ')) current.head = line.slice('HEAD '.length)
    if (line.startsWith('branch ')) current.branch = line.slice('branch '.length)
  }
  flush()
  return entries
}

function redactSecret(text, token) {
  const raw = String(text || '').trim()
  if (!raw) return ''
  return token ? raw.replaceAll(token, '[redacted]') : raw
}

function formatGitError(error, token) {
  const stderr = redactSecret(error?.stderr, token)
  const message = redactSecret(error?.message, token)
  const source = stderr || message || 'git clone 执行失败。'
  const lines = source.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  return lines.slice(-3).join(' ') || 'git clone 执行失败。'
}

export function createCloneService({
  execFile = execFileAsync,
  baseDir = defaultProjectBaseDir(),
  fs = { chmod, mkdir, mkdtemp, readdir, rm, stat, writeFile },
} = {}) {
  const resolvedBaseDir = path.resolve(baseDir)

  async function runGit(args, options = {}) {
    return execFile('git', args, {
      timeout: CLONE_TIMEOUT_MS,
      maxBuffer: MAX_OUTPUT_BYTES,
      ...options,
    })
  }

  function gitEnvForUrl(url) {
    return {
      ...process.env,
      GIT_TERMINAL_PROMPT: '0',
      ...(isSshUrl(url) ? { GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' } : {}),
    }
  }

  async function runGitForRemote(args, { url, username, token, platform, signal }) {
    if (token && shouldSupplyTokenForUrl(url, platform)) {
      const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-git-askpass-'))
      const askpassPath = path.join(tmpDir, 'askpass.sh')
      const script = [
        '#!/bin/sh',
        'case "$1" in',
        '  *Username*|*username*|*用户名*) printf \'%s\\n\' "$DSH_GIT_USERNAME" ;;',
        '  *) printf \'%s\\n\' "$DSH_GIT_PASSWORD" ;;',
        'esac',
        '',
      ].join('\n')
      const fallbackUser = platform === 'github' ? 'x-access-token' : 'oauth2'
      try {
        await fs.writeFile(askpassPath, script, 'utf8')
        await fs.chmod(askpassPath, 0o700)
        return await runGit(['-c', 'credential.helper=', ...args], {
          signal,
          env: {
            ...gitEnvForUrl(url),
            GIT_ASKPASS: askpassPath,
            DSH_GIT_USERNAME: String(username || '').trim() || fallbackUser,
            DSH_GIT_PASSWORD: token,
          },
        })
      } finally {
        await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
      }
    }
    return runGit(args, { signal, env: gitEnvForUrl(url) })
  }

  async function inspectExistingTarget(targetDir, candidateUrls, signal) {
    let info
    try {
      info = await fs.stat(targetDir)
    } catch (error) {
      if (error?.code === 'ENOENT') return { state: 'missing' }
      throw error
    }

    if (!info.isDirectory()) {
      return { state: 'conflict', reason: '目标路径已存在且不是目录。' }
    }

    try {
      await runGit(['-C', targetDir, 'rev-parse', '--is-inside-work-tree'], { signal })
      const remote = await runGit(['-C', targetDir, 'remote', 'get-url', 'origin'], { signal })
        .catch(() => ({ stdout: '' }))
      const originUrl = String(remote?.stdout || '').trim()
      const originIdentity = normalizeCloneIdentity(originUrl)
      const expectedIdentities = candidateUrls.map(normalizeCloneIdentity).filter(Boolean)
      if (originIdentity && expectedIdentities.includes(originIdentity)) {
        return { state: 'exists', originUrl }
      }
      return { state: 'conflict', reason: '目标目录已存在其他 Git 仓库。' }
    } catch (error) {
      if (signal?.aborted) throw error
      const entries = await fs.readdir(targetDir)
      if (entries.length === 0) return { state: 'empty-dir' }
      return { state: 'conflict', reason: '目标目录已存在且非空。' }
    }
  }

  async function cloneSingleUrl(cloneUrl, targetDir, username, token, platform, signal) {
    await runGitForRemote(['clone', '--', cloneUrl, targetDir], {
      url: cloneUrl,
      username,
      token,
      platform,
      signal,
    })
  }

  async function fetchOrigin(targetDir, remoteUrl, username, token, platform, signal) {
    try {
      await runGitForRemote(['-C', targetDir, 'fetch', 'origin'], {
        url: remoteUrl,
        username,
        token,
        platform,
        signal,
      })
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error
      // Fetch failure is non-fatal: an existing clone may already have the needed refs.
    }
  }

  async function checkoutBranch(targetDir, branch, signal, auth = {}) {
    await fetchOrigin(targetDir, auth.remoteUrl || '', auth.username || '', auth.token || '', auth.platform || '', signal)
    try {
      await runGit(['-C', targetDir, 'checkout', branch], { signal })
      return { checkedOut: true, error: '' }
    } catch (checkoutError) {
      try {
        await runGit(['-C', targetDir, 'checkout', '-b', branch, '--track', `origin/${branch}`], { signal })
        return { checkedOut: true, error: '' }
      } catch {
        return { checkedOut: false, error: formatGitError(checkoutError, '') }
      }
    }
  }

  async function refExists(repoDir, ref, signal) {
    try {
      await runGit(['-C', repoDir, 'show-ref', '--verify', '--quiet', ref], { signal })
      return true
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error
      return false
    }
  }

  async function resolveWorktreeStartPoint(repoDir, baseBranch, defaultBranch, signal) {
    if (baseBranch) {
      if (await refExists(repoDir, `refs/remotes/origin/${baseBranch}`, signal)) {
        return { ref: `origin/${baseBranch}`, branch: baseBranch, missing: false }
      }
      if (await refExists(repoDir, `refs/heads/${baseBranch}`, signal)) {
        return { ref: baseBranch, branch: baseBranch, missing: false }
      }
      return { ref: '', branch: baseBranch, missing: true }
    }

    if (defaultBranch) {
      if (await refExists(repoDir, `refs/remotes/origin/${defaultBranch}`, signal)) {
        return { ref: `origin/${defaultBranch}`, branch: defaultBranch, missing: false }
      }
      if (await refExists(repoDir, `refs/heads/${defaultBranch}`, signal)) {
        return { ref: defaultBranch, branch: defaultBranch, missing: false }
      }
    }

    if (await refExists(repoDir, 'refs/remotes/origin/HEAD', signal)) {
      return { ref: 'origin/HEAD', branch: '', missing: false }
    }
    return { ref: 'HEAD', branch: '', missing: false }
  }

  async function currentBranch(targetDir, signal) {
    try {
      const result = await runGit(['-C', targetDir, 'rev-parse', '--abbrev-ref', 'HEAD'], { signal })
      const branch = String(result?.stdout || '').trim()
      return branch === 'HEAD' ? '' : branch
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error
      return ''
    }
  }

  function taskWorktreeDir(dirName, taskBranch) {
    const encoded = encodeWorktreePathSegment(taskBranch)
    if (!encoded) return ''
    const containerDir = path.resolve(resolvedBaseDir, 'worktrees', dirName)
    const targetDir = path.resolve(containerDir, encoded)
    if (!targetDir.startsWith(`${containerDir}${path.sep}`)) return ''
    return targetDir
  }

  function sameLocalPath(left, right) {
    const resolvedLeft = path.resolve(left)
    const resolvedRight = path.resolve(right)
    return process.platform === 'win32'
      ? resolvedLeft.toLowerCase() === resolvedRight.toLowerCase()
      : resolvedLeft === resolvedRight
  }

  async function prepareTaskWorktree({
    mainDir,
    worktreeDir,
    baseBranch,
    defaultBranch,
    taskBranch,
    remoteUrl,
    candidateUrls,
    username,
    token,
    platform,
    signal,
  }) {
    try {
      await fetchOrigin(mainDir, remoteUrl, username, token, platform, signal)

      try {
        await runGit(['-C', mainDir, 'worktree', 'prune'], { signal })
      } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') throw error
        // Prune is only cleanup for stale metadata; adding the worktree can still proceed.
      }

      const listResult = await runGit(['-C', mainDir, 'worktree', 'list', '--porcelain'], { signal })
      const worktrees = parseWorktreeList(listResult?.stdout)
      const taskRef = `refs/heads/${taskBranch}`
      const existingEntry = worktrees.find(entry => entry.branch === taskRef)
      if (existingEntry?.dir) {
        if (sameLocalPath(existingEntry.dir, mainDir)) {
          return {
            ready: false,
            error: `任务分支 ${taskBranch} 当前正被主仓库目录占用。请先在 ${mainDir} 切换到其他分支，再开始任务。`,
          }
        }
        const existing = await inspectExistingTarget(existingEntry.dir, candidateUrls, signal)
        if (existing.state === 'exists') {
          return {
            ready: true,
            targetDir: path.normalize(existingEntry.dir),
            created: false,
            reused: true,
            startPoint: null,
          }
        }
        return {
          ready: false,
          error: `任务分支 ${taskBranch} 已登记在 worktree ${existingEntry.dir}，但该目录不可用。请先修复或移除该 worktree。`,
        }
      }

      const targetState = await inspectExistingTarget(worktreeDir, candidateUrls, signal)
      if (targetState.state === 'exists') {
        const branch = await currentBranch(worktreeDir, signal)
        if (branch === taskBranch) {
          return {
            ready: true,
            targetDir: worktreeDir,
            created: false,
            reused: true,
            startPoint: null,
          }
        }
        const stateText = branch ? `当前分支是 ${branch}` : '当前处于 detached HEAD 状态'
        return {
          ready: false,
          error: `任务工作区目录已存在，但${stateText}，不是任务分支 ${taskBranch}。`,
        }
      }
      if (targetState.state === 'conflict') {
        return { ready: false, error: `任务工作区路径不可用：${targetState.reason}` }
      }

      const branchExists = await refExists(mainDir, taskRef, signal)
      if (branchExists) {
        await fs.mkdir(path.dirname(worktreeDir), { recursive: true })
        await runGit(['-C', mainDir, 'worktree', 'add', '--', worktreeDir, taskBranch], { signal })
        return {
          ready: true,
          targetDir: worktreeDir,
          created: true,
          reused: false,
          startPoint: null,
        }
      }

      const remoteTaskRef = `refs/remotes/origin/${taskBranch}`
      if (await refExists(mainDir, remoteTaskRef, signal)) {
        await fs.mkdir(path.dirname(worktreeDir), { recursive: true })
        await runGit(['-C', mainDir, 'worktree', 'add', '-b', taskBranch, '--', worktreeDir, `origin/${taskBranch}`], { signal })
        return {
          ready: true,
          targetDir: worktreeDir,
          created: true,
          reused: false,
          startPoint: { ref: `origin/${taskBranch}`, branch: '', missing: false },
        }
      }

      const startPoint = await resolveWorktreeStartPoint(mainDir, baseBranch, defaultBranch, signal)
      if (!startPoint.ref) {
        return {
          ready: false,
          error: `找不到基础分支 ${baseBranch}。请确认该分支已推送到远端仓库。`,
        }
      }
      await fs.mkdir(path.dirname(worktreeDir), { recursive: true })
      await runGit(['-C', mainDir, 'worktree', 'add', '-b', taskBranch, '--', worktreeDir, startPoint.ref], { signal })
      return {
        ready: true,
        targetDir: worktreeDir,
        created: true,
        reused: false,
        startPoint,
      }
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error
      return { ready: false, error: formatGitError(error, token) }
    }
  }

  async function finalizeRepositoryPreparation({
    status,
    displayName,
    dirName,
    mainDir,
    cloneUrl,
    remoteUrl,
    candidateUrls,
    repoBranch,
    defaultBranch,
    taskBranch,
    username,
    token,
    platform,
    signal,
  }) {
    if (taskBranch) {
      const worktreeDir = taskWorktreeDir(dirName, taskBranch)
      if (!worktreeDir) {
        return {
          name: displayName,
          path: dirName,
          targetDir: '',
          repositoryDir: mainDir,
          cloneUrl,
          status: 'failed',
          branch: taskBranch,
          baseBranch: repoBranch || defaultBranch,
          branchCheckedOut: false,
          worktree: true,
          error: '任务 ID 无法转换为安全的本地 worktree 目录。',
        }
      }
      const prepared = await prepareTaskWorktree({
        mainDir,
        worktreeDir,
        baseBranch: repoBranch,
        defaultBranch,
        taskBranch,
        remoteUrl,
        candidateUrls,
        username,
        token,
        platform,
        signal,
      })
      if (!prepared.ready) {
        return {
          name: displayName,
          path: dirName,
          targetDir: worktreeDir,
          repositoryDir: mainDir,
          cloneUrl,
          status: 'failed',
          branch: taskBranch,
          baseBranch: repoBranch || defaultBranch,
          branchCheckedOut: false,
          worktree: true,
          error: prepared.error || '任务 worktree 准备失败。',
        }
      }
      return {
        name: displayName,
        path: dirName,
        targetDir: prepared.targetDir,
        repositoryDir: mainDir,
        cloneUrl,
        status,
        branch: taskBranch,
        baseBranch: prepared.startPoint?.branch || repoBranch || defaultBranch || '',
        baseRef: prepared.startPoint?.ref || '',
        branchCheckedOut: true,
        worktree: true,
        worktreeCreated: Boolean(prepared.created),
        worktreeReused: Boolean(prepared.reused),
        error: '',
      }
    }

    const branchResult = repoBranch
      ? await checkoutBranch(mainDir, repoBranch, signal, { remoteUrl, username, token, platform })
      : { checkedOut: false, error: '' }
    return {
      name: displayName,
      path: dirName,
      targetDir: mainDir,
      cloneUrl,
      status,
      branch: repoBranch,
      branchCheckedOut: branchResult.checkedOut,
      error: branchResult.error,
    }
  }

  async function cloneRepositories({
    repositories = [],
    username = '',
    token = '',
    platform = '',
    branch = '',
    worktreeBranch = '',
    signal,
  } = {}) {
    if (!Array.isArray(repositories) || repositories.length === 0) {
      return { baseDir: resolvedBaseDir, empty: true, results: [] }
    }

    await fs.mkdir(resolvedBaseDir, { recursive: true })
    const results = []
    const cleanBranch = sanitizeBranch(branch)
    const cleanWorktreeBranch = sanitizeBranch(worktreeBranch)

    for (const repo of repositories) {
      signal?.throwIfAborted()
      const dirName = sanitizeDirSegment(repo?.path) || sanitizeDirSegment(repo?.name)
      const displayName = String(repo?.name || dirName || '').trim()
      if (!dirName) {
        results.push({
          name: displayName || '未知仓库',
          path: '',
          targetDir: '',
          cloneUrl: '',
          status: 'failed',
          error: '仓库目录名称无效。',
        })
        continue
      }

      const targetDir = path.resolve(resolvedBaseDir, dirName)
      if (!targetDir.startsWith(`${resolvedBaseDir}${path.sep}`)) {
        results.push({
          name: displayName,
          path: dirName,
          targetDir: '',
          cloneUrl: '',
          status: 'failed',
          error: '仓库目标路径不安全。',
        })
        continue
      }
      const repoBranch = sanitizeBranch(repo?.branch) || cleanBranch
      const defaultBranch = sanitizeBranch(repo?.defaultBranch)

      const httpUrl = isSafeCloneUrl(repo?.httpUrl) ? repo.httpUrl.trim() : ''
      const sshUrl = isSafeCloneUrl(repo?.sshUrl) ? repo.sshUrl.trim() : ''
      const primaryUrl = httpUrl || sshUrl
      if (!primaryUrl) {
        results.push({
          name: displayName,
          path: dirName,
          targetDir,
          cloneUrl: '',
          status: 'failed',
          error: '缺少可用的仓库克隆地址。',
        })
        continue
      }

      const candidateUrls = [httpUrl, sshUrl]
      const preparation = {
        displayName,
        dirName,
        mainDir: targetDir,
        candidateUrls,
        repoBranch,
        defaultBranch,
        taskBranch: cleanWorktreeBranch,
        username,
        token,
        platform,
        signal,
      }
      const existing = await inspectExistingTarget(targetDir, candidateUrls, signal)
      if (existing.state === 'exists') {
        results.push(await finalizeRepositoryPreparation({
          ...preparation,
          status: 'exists',
          cloneUrl: primaryUrl,
          remoteUrl: existing.originUrl || primaryUrl,
        }))
        continue
      }
      if (existing.state === 'conflict') {
        results.push({
          name: displayName,
          path: dirName,
          targetDir,
          cloneUrl: primaryUrl,
          status: 'failed',
          error: existing.reason,
        })
        continue
      }

      try {
        await cloneSingleUrl(primaryUrl, targetDir, username, token, platform, signal)
        results.push(await finalizeRepositoryPreparation({
          ...preparation,
          status: 'cloned',
          cloneUrl: primaryUrl,
          remoteUrl: primaryUrl,
        }))
      } catch (primaryError) {
        if (signal?.aborted || primaryError?.name === 'AbortError') throw primaryError
        if (httpUrl && sshUrl && sshUrl !== primaryUrl) {
          const afterFail = await inspectExistingTarget(targetDir, candidateUrls, signal)
          if (afterFail.state === 'missing' || afterFail.state === 'empty-dir') {
            try {
              await cloneSingleUrl(sshUrl, targetDir, username, token, platform, signal)
              results.push(await finalizeRepositoryPreparation({
                ...preparation,
                status: 'cloned',
                cloneUrl: sshUrl,
                remoteUrl: sshUrl,
              }))
              continue
            } catch (sshError) {
              if (signal?.aborted || sshError?.name === 'AbortError') throw sshError
            }
          }
        }
        results.push({
          name: displayName,
          path: dirName,
          targetDir,
          cloneUrl: primaryUrl,
          status: 'failed',
          error: formatGitError(primaryError, token),
        })
      }
    }

    return {
      baseDir: resolvedBaseDir,
      empty: false,
      results,
    }
  }

  return {
    baseDir: () => resolvedBaseDir,
    cloneRepositories,
  }
}
