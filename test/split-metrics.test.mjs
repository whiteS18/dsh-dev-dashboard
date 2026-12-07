import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'

const LIMIT = 50

function measureFunction(lines, name) {
  const declaration = new RegExp(`^(\\s*)(?:async\\s+)?function\\s+${name}\\b`)
  const callback = new RegExp(`^(\\s*)const\\s+${name}\\s*=\\s*React\\.useCallback`)
  for (const [pattern, closing] of [
    [declaration, indent => line => line === `${indent}}`],
    [callback, indent => line => line.startsWith(`${indent}}, [`)],
  ]) {
    const start = lines.findIndex(line => pattern.test(line))
    if (start < 0) continue
    const indent = lines[start].match(pattern)[1]
    const isClosing = closing(indent)
    const end = lines.findIndex((line, index) => index > start && isClosing(line))
    assert.ok(end > start, `cannot find end of ${name}`)
    const signature = lines.slice(start, end + 1).join('\n')
    const open = signature.indexOf('(')
    const close = findMatchingParen(signature, open)
    const rawParams = signature.slice(open + 1, close).trim()
    const paramCount = rawParams ? countTopLevelCommas(rawParams) + 1 : 0
    return { lineCount: end - start + 1, paramCount }
  }
  assert.fail(`function not found: ${name}`)
}

function findMatchingParen(text, open) {
  let depth = 0
  let quote = ''
  for (let index = open; index < text.length; index++) {
    const char = text[index]
    if (quote) {
      if (char === '\\') index += 1
      else if (char === quote) quote = ''
      continue
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char
      continue
    }
    if (char === '(') depth += 1
    else if (char === ')') {
      depth -= 1
      if (depth === 0) return index
    }
  }
  assert.fail('unclosed parameter list')
}

function countTopLevelCommas(text) {
  let depth = 0
  let count = 0
  for (const char of text) {
    if (char === '(' || char === '[' || char === '{') depth += 1
    else if (char === ')' || char === ']' || char === '}') depth -= 1
    else if (char === ',' && depth === 0) count += 1
  }
  return count
}

const clientFunctions = [
  'submitConfirmedPrPrompt',
  'ReviewHandoffModal',
  'renderWorkflowModeControls',
  'renderWorkflowOrderMeta',
  'renderIntegrationTextField',
  'renderIntegrationTriageField',
  'renderIntegrationMergeAuthorization',
  'renderIntegrationControls',
  'reviewHandoffDerived',
  'reviewHandoffTitle',
  'generateReviewHandoff',
  'verifyReviewHandoff',
  'copyReviewHandoffPrompt',
  'buildReviewHandoffFooter',
  'renderReviewHandoffSummary',
  'renderReviewHandoffForm',
  'renderReviewHandoffPrompt',
  'renderReviewHandoffVerify',
  'buildPrConfirmSubmission',
  'savePrDispatchOrder',
  'cloneConfirmedPrRepo',
  'resumeConfirmedPrWorkspacePrompt',
  'showConfirmedPrCloneEmpty',
  'showConfirmedPrCloneFailure',
  'openConfirmedPrWorkspaces',
  'saveActivePrDispatchOrder',
  'showConfirmedPrWorkspaceFailure',
  'showConfirmedPrSubmissionFailure',
  'beginConfirmedPrSubmission',
  'runConfirmedPrWorktreeSession',
  'runConfirmedPrSubmission',
]

const cloneFunctions = [
  'preparePrReviewWorktree',
  'prepareExpInPlace',
  'checkoutExpExistingBranch',
  'createExpTaskBranch',
  'guardPrReviewMainRepo',
  'resolvePrReviewRef',
  'reuseDetachedReviewWorktree',
  'createDetachedReviewWorktree',
]

// src/client.js is only the assembly shell — the measured functions live in
// the src/client/*.js fragments it includes, so scan all of them (plus the
// shell itself, which also hosts the factory tail).
async function sourceLinesFor(files) {
  const buffers = await Promise.all(
    files.map(file => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8')),
  )
  return buffers.join('\n').split(/\r?\n/)
}

async function assertMeasurements(files, names, label) {
  const lines = await sourceLinesFor(files)
  for (const name of names) {
    const { lineCount, paramCount } = measureFunction(lines, name)
    assert.ok(lineCount <= LIMIT, `${label}:${name} is ${lineCount} lines (limit ${LIMIT})`)
    assert.ok(paramCount <= 3, `${label}:${name} has ${paramCount} positional parameters (limit 3)`)
  }
}

test('R1 client splits keep every touched and new function within 50 lines and 3 positional parameters', async () => {
  const fragments = (await readdir(new URL('../src/client', import.meta.url)))
    .filter(file => file.endsWith('.js'))
    .sort()
  await assertMeasurements(['client.js', ...fragments.map(f => `client/${f}`)], clientFunctions, 'client.js')
})

test('R1 clone splits keep every touched and new function within 50 lines and 3 positional parameters', async () => {
  await assertMeasurements(['clone.js', 'clone-utils.js'], cloneFunctions, 'clone.js')
})
