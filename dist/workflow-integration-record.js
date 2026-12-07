import { computeFrontier } from './workflow-integration.js'

function recordError(code, message, details = {}) {
  const error = new Error(message)
  error.code = code
  error.details = details
  return error
}

function normalizeBlockedBy(value) {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) throw recordError('invalid-integration-graph', '切片的 blockedBy 必须是数组。')
  return [...new Set(value.map(item => String(item || '').trim()).filter(Boolean))]
}

// A form submission may add dependencies but must never clear existing ones:
// an empty array (often synthesized from an unedited "Blocked by" field) would
// otherwise unlock a slice that is still waiting on an unmerged predecessor.
function mergeBlockedBy(previousValue, incomingValue) {
  const previous = normalizeBlockedBy(previousValue) || []
  const incoming = normalizeBlockedBy(incomingValue)
  if (incoming === undefined) return previous
  return [...new Set([...previous, ...incoming])]
}

function mergeOneSlice(byId, incoming, allowMergeStateMutation) {
  const sliceId = String(incoming?.sliceId || '').trim()
  if (!sliceId) throw recordError('invalid-integration-graph', '存在缺少 sliceId 的切片更新。')
  const previous = byId.get(sliceId)
  if (!previous) {
    if (Boolean(incoming.mergedToIntegration) && !allowMergeStateMutation) {
      throw recordError(
        'integration-merge-state-protected',
        `不允许直接写入已合入切片 ${sliceId}（mergedToIntegration=true）；必须由 merger 显式更新。`,
        { sliceId },
      )
    }
    byId.set(sliceId, {
      ...incoming,
      sliceId,
      blockedBy: normalizeBlockedBy(incoming.blockedBy) || [],
      mergedToIntegration: Boolean(incoming.mergedToIntegration),
    })
    return
  }
  const hasMergeField = incoming.mergedToIntegration !== undefined
  const wantsMergeChange = hasMergeField
    && Boolean(incoming.mergedToIntegration) !== Boolean(previous.mergedToIntegration)
  if (wantsMergeChange && !allowMergeStateMutation) {
    throw recordError(
      'integration-merge-state-protected',
      `不允许通过派工表单修改切片 ${sliceId} 的已合入状态；必须由 merger 显式更新。`,
      { sliceId },
    )
  }
  byId.set(sliceId, {
    ...previous,
    ...incoming,
    sliceId,
    branch: String(incoming.branch || previous.branch || '').trim(),
    triageRole: String(incoming.triageRole || previous.triageRole || '').trim(),
    blockedBy: mergeBlockedBy(previous.blockedBy, incoming.blockedBy),
    mergedToIntegration: allowMergeStateMutation && hasMergeField
      ? Boolean(incoming.mergedToIntegration)
      : Boolean(previous.mergedToIntegration),
  })
}

export function mergeIntegrationSlices(existingSlices, incomingSlices, options = {}) {
  const allowMergeStateMutation = Boolean(options?.allowMergeStateMutation)
  const previousSlices = Array.isArray(existingSlices) ? existingSlices : []
  if (!Array.isArray(incomingSlices) || incomingSlices.length === 0) return [...previousSlices]
  const byId = new Map()
  for (const slice of previousSlices) {
    const sliceId = String(slice?.sliceId || '').trim()
    if (sliceId) byId.set(sliceId, { ...slice, sliceId })
  }
  for (const incoming of incomingSlices) mergeOneSlice(byId, incoming, allowMergeStateMutation)
  return [...byId.values()]
}

function mergeCircuitBreaker(existingBreaker, incomingBreaker, allowReset) {
  const base = { tripped: false, reason: '', consecutiveFailures: 0, ...(existingBreaker || {}) }
  if (!incomingBreaker || typeof incomingBreaker !== 'object') return base
  if (base.tripped && incomingBreaker.tripped === false && !allowReset) {
    throw recordError(
      'integration-circuit-breaker-protected',
      '已触发的 integration 硬熔断不允许通过表单静默重置，请先报人工裁决。',
    )
  }
  const next = { ...base, ...incomingBreaker }
  if (base.tripped && !allowReset) {
    next.tripped = true
    next.reason = incomingBreaker.reason || base.reason
    next.consecutiveFailures = Math.max(
      Number(base.consecutiveFailures || 0),
      Number(incomingBreaker.consecutiveFailures || 0),
    )
  }
  return next
}

function mergeAuthorization(existing, input) {
  return {
    authorized: false,
    scope: 'none',
    authorizedAt: '',
    note: 'dashboard 不执行内部 merge，仅记录人工授权供 merger 使用',
    ...(existing || {}),
    ...(input || {}),
  }
}

export function buildIntegrationRecord({
  featureSlug,
  input = {},
  existing = null,
  ownership = null,
  options = {},
} = {}) {
  const slices = mergeIntegrationSlices(existing?.slices, input.slices, options)
  const { frontier, blocked, merged } = computeFrontier(slices)
  const now = new Date().toISOString()
  return {
    ...(existing || {}),
    ...input,
    schemaVersion: 'dev-loop-v3',
    featureSlug,
    integrationBranch: String(input.integrationBranch || existing?.integrationBranch || `feat/${featureSlug}`).trim(),
    integrationBaseBranch: String(input.integrationBaseBranch || existing?.integrationBaseBranch || 'origin/master').trim(),
    internalMergeAuthorization: mergeAuthorization(
      existing?.internalMergeAuthorization,
      input.internalMergeAuthorization,
    ),
    circuitBreaker: mergeCircuitBreaker(
      existing?.circuitBreaker,
      input.circuitBreaker,
      Boolean(options?.allowCircuitBreakerReset),
    ),
    slices,
    frontier,
    blockedSlices: blocked,
    mergedSlices: merged,
    ...(ownership ? { ownership: { ...ownership } } : {}),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
}
