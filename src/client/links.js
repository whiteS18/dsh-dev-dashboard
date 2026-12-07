// Bundle fragment of src/client.js — concatenated into dist/client.js by
// build.mjs at an /* include: */ marker. Lives inside the module factory scope:
// no imports/exports here; shared helpers come from sibling fragments.

    /**
     * Yunxiao's workitem API does not return a Web URL. Projex workitems resolve
     * at `/projex/project/<projectId>/<category>/<workitemId>`, where `<category>`
     * is an allowlisted lowercase workitem category (`req`, `bug`, `task`, ...).
     * Every dynamic segment is encoded and only the fixed official host is used.
     */

    function codeupWebUrl(spaceId, category, issueId) {
      const space = String(spaceId || '').trim()
      const type = String(category || '').trim().toLowerCase()
      const id = String(issueId || '').trim()
      if (!space || !id || !Object.hasOwn(YUNXIAO_CATEGORY_PATHS, type)) return ''
      return `https://devops.aliyun.com/projex/project/${encodeURIComponent(space)}/${YUNXIAO_CATEGORY_PATHS[type]}/${encodeURIComponent(id)}`
    }

    function githubWebUrl(rawUrl) {
      const href = safeHttpUrl(rawUrl)
      if (!href) return ''
      try {
        const parsed = new URL(href)
        const host = parsed.hostname.toLowerCase()
        return parsed.protocol === 'https:' && (host === 'github.com' || host.endsWith('.github.com'))
          ? parsed.href
          : ''
      } catch (_error) {
        return ''
      }
    }

    function codeupRepoWebUrl(rawUrl) {
      const href = safeHttpUrl(rawUrl)
      if (!href) return ''
      try {
        const parsed = new URL(href)
        const host = parsed.hostname.toLowerCase()
        return parsed.protocol === 'https:' && (host === 'codeup.aliyun.com' || host.endsWith('.codeup.aliyun.com'))
          ? parsed.href
          : ''
      } catch (_error) {
        return ''
      }
    }

    function repoExternalLink(t, platform, repo) {
      if (!repo) return null
      if (platform === 'github') {
        const href = githubWebUrl(repo.webUrl)
        return href ? { href, label: t('openInGitHub') } : null
      }
      if (platform === 'codeup') {
        const href = codeupRepoWebUrl(repo.webUrl)
        return href ? { href, label: t('openInCodeup') } : null
      }
      return null
    }

    function repoVisibilityBadge(t, visibility) {
      const normalized = String(visibility || '').trim().toLowerCase()
      if (normalized === 'private') return { label: t('visibilityPrivate'), className: '' }
      if (normalized === 'internal') return { label: t('visibilityInternal'), className: `${CN}__issueBadgeActive` }
      if (normalized === 'public') return { label: t('visibilityPublic'), className: `${CN}__issueBadgeDone` }
      return null
    }

    function prStateBadge(t, state) {
      const normalized = String(state || '').trim().toLowerCase()
      if (normalized === 'merged') return { label: t('prStateMerged'), className: `${CN}__issueBadgeDone` }
      if (normalized === 'closed') return { label: t('prStateClosed'), className: '' }
      return { label: t('prStateOpen'), className: `${CN}__issueBadgeActive` }
    }

    function prExternalLink(t, platform, pr, detail) {
      const rawUrl = detail?.webUrl || pr?.webUrl
      if (!rawUrl) return null
      if (platform === 'github') {
        const href = githubWebUrl(rawUrl)
        return href ? { href, label: t('openInGitHub') } : null
      }
      if (platform === 'codeup') {
        const href = codeupRepoWebUrl(rawUrl)
        return href ? { href, label: t('openInCodeup') } : null
      }
      return null
    }

    function formatPrDiffStats(t, detail) {
      const parts = []
      if (typeof detail?.additions === 'number' || typeof detail?.deletions === 'number') {
        parts.push(`+${detail.additions ?? 0} / -${detail.deletions ?? 0}`)
      }
      if (typeof detail?.changedFiles === 'number') {
        parts.push(`${detail.changedFiles} ${t('prFilesChanged')}`)
      }
      return parts.join(' · ')
    }

    function issueExternalLink(t, platform, issue, detail) {
      if (platform === 'github') {
        const href = githubWebUrl(detail?.webUrl || issue?.webUrl)
        return href ? { href, label: t('openInGitHub') } : null
      }
      const categoryPath = workitemCategoryKind(detail) || workitemCategoryKind(issue)
      const href = codeupWebUrl(
        detail?.space?.id || issue?.space?.id,
        categoryPath,
        detail?.id || issue?.id,
      )
      return href ? { href, label: t('openInCodeup') } : null
    }

    function taskIssueUrl(platform, issue, detail) {
      if (platform === 'github') {
        return githubWebUrl(detail?.webUrl || issue?.webUrl)
      }
      const categoryPath = workitemCategoryKind(detail) || workitemCategoryKind(issue)
      return codeupWebUrl(
        detail?.space?.id || issue?.space?.id,
        categoryPath,
        detail?.id || issue?.id,
      )
    }
