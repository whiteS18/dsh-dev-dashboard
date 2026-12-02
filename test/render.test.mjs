import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const zhDict = {
  title: 'Git 工作台', back: '返回对话',
  accountSelect: '选择 Git 账户', addAccount: '新增 Git 账户',
  manageAccounts: '管理账户', accountListTitle: '管理 Git 账户',
  accountListEmpty: '当前没有已配置的 Git 账户。', currentAccount: '当前',
  backToList: '返回列表', close: '关闭',
  edit: '编辑', delete: '删除', editFormTitle: '编辑 Git 账户',
  editTokenHint: '留空表示保留当前访问令牌', saveChanges: '保存修改',
  confirmDeleteTitle: '删除账户', confirmDeleteDescription: '此操作无法撤销',
  confirmDeleteAction: '确认删除',
  emptyTitle: '还没有 Git 账户', emptyDescription: '选择 Git 托管平台并配置账户。',
  formTitle: '新增 Git 账户', platform: '托管平台', username: '用户名',
  token: '访问令牌', tokenPlaceholder: '输入访问令牌',
  tokenHint: '令牌仅写入本机凭据存储', save: '保存账户', cancel: '取消',
  issues: 'Codeup 工作项', githubIssues: 'GitHub Issues', scopeAll: '我负责或参与',
  organization: '组织', owner: '所有者', allOwners: '全部所有者',
  project: '项目', repository: '仓库', allProjects: '全部项目', allRepositories: '全部仓库',
  refresh: '刷新', refreshing: '正在刷新…',
  issuesLoading: '正在读取 Codeup 工作项…', githubIssuesLoading: '正在读取 GitHub Issues…',
  issueCount: '个工作项', githubIssueCount: '个 Issue',
  totalPrefix: '共', loadedCount: '已加载', countingTotal: '正在统计总数…',
  noIssues: '没有匹配的工作项', noIssuesDescription: '可以尝试切换范围、组织或项目。',
  noGithubIssues: '没有匹配的 Issue', noGithubIssuesDescription: '可以尝试切换所有者或仓库，或在 GitHub 中创建 Issue 后刷新。',
  selectIssuePrompt: '点击左侧任务查看详细描述',
  truncated: '结果可能不完整：本次查询已达到扫描上限。',
  detailLoading: '正在读取详情…', detailError: '详情读取失败。',
  description: '任务描述', noDescription: '暂无描述。',
  serialNumber: '编号', type: '类型', typeBug: '缺陷', typeTask: '任务', typeReq: '需求', typeIssue: 'Issue', status: '状态', assignedTo: '负责人',
  participants: '参与人', creator: '创建人', updatedAt: '更新时间', createdAt: '创建时间',
  labels: '标签', otherFields: '其他字段', openInCodeup: '在云效中打开', openInGitHub: '在 GitHub 中打开',
  relationAssigned: '负责人', relationParticipant: '参与人',
  actionStart: '开始', actionContinue: '继续', actionHandle: '处理',
  cloneModalTitleStart: '开始任务', cloneModalTitleContinue: '继续任务',
  cloneLoading: '正在查询该任务关联的仓库，并以任务 ID 创建 git worktree…',
  cloneNoRepos: '该任务没有关联仓库，请先去关联。',
  cloneTargetDir: '目标目录', cloneBranchInfo: '开发分支',
  cloneStatusCloned: '克隆成功', cloneStatusExists: '已存在，已跳过', cloneStatusFailed: '克隆失败',
  cloneStatusWorktreeCreated: '已创建任务 worktree', cloneStatusWorktreeReused: '已复用任务 worktree',
  cloneAllSuccess: '关联仓库已准备就绪。',
  clonePartialFailure: '部分仓库克隆失败，请检查权限或本地目录后重试。',
  cloneError: '克隆关联仓库失败。',
  cloneOpeningWorkspace: '正在以该仓库开启工作区…',
  cloneWorkspaceError: '仓库已就绪，但自动开启工作区失败。',
  copyCode: '复制代码', copied: '已复制', footnotes: '注释',
  noOrganizations: '这个账户没有可用的云效组织。', noProjects: '这个组织下没有可用项目。',
  noRepositories: '这个账户下没有可访问的 GitHub 仓库。',
  loadMore: '加载更多', loadingMore: '正在加载更多工作项…', loadingMoreGithub: '正在加载更多 Issue…',
  noMoreIssues: '已加载全部工作项', noMoreGithubIssues: '已加载全部 Issue',
  loadMoreError: '加载更多工作项失败。', loadMoreGithubError: '加载更多 Issue 失败。',
  unsupportedIssues: '该平台尚未接入 Issue 获取',
  unsupportedDescription: '目前支持 Codeup（云效项目协作）和 GitHub 的 Issue 获取。',
  issueUnavailable: '当前连接不可用，无法读取工作项。', retry: '重试',
  viewModeSelect: '切换视图', viewTasks: '查看任务', viewRepos: '查看仓库',
  repos: 'Codeup 仓库', githubRepos: 'GitHub 仓库',
  reposLoading: '正在读取 Codeup 仓库…', githubReposLoading: '正在读取 GitHub 仓库…',
  repoCount: '个仓库', noRepos: '没有匹配的仓库',
  noReposDescription: '可以尝试切换组织或清空搜索条件后刷新。',
  noGithubReposDescription: '可以尝试切换所有者或清空搜索条件后刷新。',
  selectRepoPrompt: '点击左侧仓库查看详细信息', repoSearchPlaceholder: '搜索仓库…',
  repoUnavailable: '当前连接不可用，无法读取仓库列表。',
  unsupportedRepos: '该平台尚未接入仓库获取',
  unsupportedReposDescription: '目前支持 Codeup（云效）和 GitHub 的仓库获取与克隆。',
  loadingMoreRepos: '正在加载更多仓库…', noMoreRepos: '已加载全部仓库',
  loadMoreReposError: '加载更多仓库失败。',
  repoVisibility: '可见性', visibilityPrivate: '私有', visibilityInternal: '内部', visibilityPublic: '公开',
  repoArchived: '已归档', repoFork: 'Fork', repoDefaultBranch: '默认分支',
  repoLanguage: '主要语言', repoNamespace: '命名空间', repoCloneUrls: '克隆地址',
  repoCloneHttps: 'HTTPS', repoCloneSsh: 'SSH',
  repoDescription: '仓库简介', repoNoDescription: '暂无简介。',
  repoStars: '星标', repoForks: 'Fork 数', repoOpenIssues: '打开的 Issue',
  cloneToLocal: '克隆到本地', cloningToLocal: '克隆中…',
  repoCloneModalTitle: '克隆仓库', repoCloneLoading: '正在将该仓库克隆到 ~/project…',
  repoCloneNotFound: '未找到该仓库的克隆地址。',
  repoCloneSuccess: '仓库已克隆到本地。', repoCloneExists: '本地已存在该仓库。',
  repoCloneFailed: '仓库克隆失败，请检查权限或本地目录后重试。',
  repoCloneError: '克隆仓库失败。',
  repoCreateWorkspacePrompt: '是否创建该仓库的工作区？',
  repoCreateWorkspaceConfirm: '是', repoCreateWorkspaceCancel: '否',
  viewPrs: '查看 PR', prs: 'Codeup 合并请求', githubPrs: 'GitHub Pull Requests',
  prsLoading: '正在读取 Codeup 合并请求…', githubPrsLoading: '正在读取 GitHub PR…',
  prCount: '个 PR', noPrs: '没有匹配的 PR',
  noPrsDescription: '可以尝试切换组织、仓库、状态或清空搜索条件后刷新。',
  noGithubPrsDescription: '可以尝试切换所有者、仓库、状态或清空搜索条件后刷新。',
  selectPrPrompt: '点击左侧 PR 查看详细信息', prSearchPlaceholder: '搜索 PR…',
  prUnavailable: '当前连接不可用，无法读取 PR 列表。',
  unsupportedPrs: '该平台尚未接入 PR 获取',
  unsupportedPrsDescription: '目前支持 Codeup（云效合并请求）和 GitHub 的 Pull Request 获取。',
  loadingMorePrs: '正在加载更多 PR…', noMorePrs: '已加载全部 PR',
  loadMorePrsError: '加载更多 PR 失败。',
  prState: 'PR 状态', prStateAll: '全部状态', prStateOpen: '开放中', prStateMerged: '已合并', prStateClosed: '已关闭',
  prDraft: '草稿', prConflict: '存在冲突', prBranches: '分支',
  prAuthor: '创建人', prReviewers: '评审人', prAssignees: '负责人',
  prMergedAt: '合并时间', prComments: '评论数', prCommits: '提交数',
  prDiffStats: '变更统计', prFilesChanged: '个文件', prDescription: 'PR 描述',
  prTruncated: '结果可能不完整：仓库或 PR 数量较多，仅展示最近更新的部分结果。请选择单个仓库查看完整列表。',
  prStartModalTitle: '处理 PR',
  prStartLoading: '正在克隆该 PR 对应的仓库到 ~/project…',
  cloneStartingAgent: '正在创建对话并启动处理流程…',
  skillKickoffError: '工作区已开启，但自动发送消息失败。',
  sessionUnavailable: '工作区已开启，但当前环境不支持自动发送消息（remote.session 不可用）。',
  promptSettings: '消息模板',
  promptSettingsTitle: '自动发送消息设置',
  promptSettingsEnabled: '点击开始 / 继续 / 处理时自动新建会话并发送消息',
  promptSettingsConfirm: '发送前弹出预览，允许编辑后再发送',
  promptSettingsTabTaskStart: '任务 · 开始',
  promptSettingsTabTaskContinue: '任务 · 继续',
  promptSettingsTabPrHandle: 'PR · 处理',
  promptSettingsTemplateLabel: '消息内容模板',
  promptSettingsTemplatePlaceholder: '输入自动发送给 AI 的消息模板，留空则使用默认模板…',
  promptSettingsVarsHint: '点击下方变量可插入到模板中：',
  promptSettingsReset: '恢复默认',
  promptSettingsSave: '保存设置',
  promptSettingsSaveError: '消息模板保存失败，请重试。',
  promptSettingsReadonly: '当前配置不可写，无法保存消息模板设置。',
  promptPreviewHint: '工作区已就绪。确认或修改以下消息后，将打开工作区、新建会话并发送给 AI：',
  promptPreviewSend: '确认发送',
  promptPreviewSkip: '跳过发送，仅打开工作区',
  promptPreviewModel: '会话模型',
  promptPreviewModelDefault: '默认模型',
  promptPreviewModelLoading: '正在读取模型列表…',
  promptPreviewModelUnavailable: '模型列表读取失败，本次会话将使用默认模型。',
  promptPreviewReasoning: '推理强度',
  promptPreviewReasoningDefault: '默认',
}

const source = await readFile(new URL('../dist/client.js', import.meta.url), 'utf8')

/**
 * Minimal hook-driven renderer: function components are invoked with an
 * injected useState queue so the real JSX tree renders without a DOM.
 */
function harness({ primitivesMock = {} } = {}) {
  let definition
  const context = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    console, AbortController, Intl, Date, URL,
  }
  vm.runInNewContext(source, context)

  let queue = []
  let index = 0
  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const slot = queue[index++]
      if (Array.isArray(slot)) return slot
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect() {},
    useCallback(fn) { return fn },
    useSyncExternalStore(subscribe, getSnapshot) { return getSnapshot() },
    useId() { return 'test-id' },
    useRef() { return { current: null } },
    __setQueue(next) { queue = next || []; index = 0 },
  }
  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return primitivesMock
    throw new Error(`Unexpected require: ${name}`)
  })

  const registrations = []
  const form = {
    getSnapshot: () => ({ ...form.snapshot }),
    subscribe: () => () => {},
    set: async () => true,
    mutate: async () => true,
    snapshot: { status: 'ready', writable: true, value: undefined },
  }
  const ctx = {
    effect(setup) { return setup() },
    locale: {
      register() { return () => {} },
      bind() { return key => zhDict[key] ?? key },
    },
    configForms: { get: () => form },
    remote: { credentials: {} },
    connection: { rpc: { call: async () => ({ ok: true, value: {} }) } },
    layout: {
      panelInfo: { getSnapshot: () => ({ activePanelId: null }) },
      selectPanel() {},
    },
    slots: {
      inject(owner, setup) { return setup() },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
  }
  plugin.apply(ctx)
  const main = registrations.find(item => item.options.name === 'main')
  assert.ok(main)
  const props = { ...main.options.inject(), t: key => zhDict[key] ?? key }

  function render(stateMap) {
    const texts = []
    const nodes = []
    const visit = (node) => {
      if (node === null || node === undefined || node === false || node === true) return
      if (Array.isArray(node)) { node.forEach(visit); return }
      if (typeof node === 'string' || typeof node === 'number') { texts.push(String(node)); return }
      if (typeof node !== 'object') return
      const { type, props: nodeProps, children } = node
      if (typeof type === 'function') {
        React.__setQueue(stateMap[type.name] || [])
        visit(type({ ...nodeProps, children }))
        return
      }
      nodes.push({ tag: type, props: nodeProps || {} })
      if (nodeProps?.anchor) visit(nodeProps.anchor)
      if (nodeProps?.footer) visit(nodeProps.footer)
      children.forEach(visit)
    }
    visit(React.createElement(main.component, props))
    return { text: texts.join(' '), texts, nodes }
  }

  return { render, form }
}

function makeIssue(overrides = {}) {
  return {
    id: 'issue-1',
    title: '修复登录超时',
    subject: '修复登录超时',
    serialNumber: 'EWUX-3759',
    status: { id: '100010', name: '处理中', displayName: '处理中', nameEn: 'In Progress' },
    statusStageId: '2',
    workitemType: { id: 'type-task', name: '任务' },
    categoryId: 'Task',
    space: { id: 'proj-1', name: '项目一' },
    assignedTo: { id: 'u1', name: '宋传伟' },
    participants: [{ id: 'u2', name: '周冬伟' }],
    creator: { id: 'u1', name: '宋传伟' },
    gmtCreate: '2026-11-18T09:00:00.000Z',
    gmtModified: '2026-11-19T10:00:00.000Z',
    relations: ['assigned', 'participant'],
    description: '## 任务内容\n把登录超时从 **30s** 改成 `60s`。\n- 检查网关超时',
    formatType: 'MARKDOWN',
    customFieldValues: [{
      fieldId: 'priority', fieldName: '优先级', fieldFormat: 'list',
      values: [{ identifier: 'high', displayValue: '高' }],
      displayValues: ['高'], displayValue: '高',
    }],
    ...overrides,
  }
}

function issueData(overrides = {}) {
  const item = makeIssue()
  return {
    user: { id: 'u1', name: '宋传伟' },
    organizations: [{ id: 'org-1', name: '我的组织' }],
    projects: [{ id: 'proj-1', name: '项目一' }],
    selectedOrganizationId: 'org-1',
    selectedProjectId: 'all',
    scope: 'all',
    items: [item],
    totalCount: 1,
    truncated: true,
    stats: { projectsSearched: 1, itemsReturned: 1 },
    ...overrides,
  }
}

function pageStates(data, {
  modal = { kind: 'closed', accountId: '', returnToList: false },
  setModal = () => {},
  deletingId = '',
  platform = 'github',
  username = '',
  selectedIssueId = 'issue-1',
  countState = { status: 'ready', total: null, truncated: false },
  cloneState = { status: 'idle', issue: null, actionKind: 'start', baseDir: '', results: [], error: '' },
  issueStateOverrides = {},
  detailItem = null,
} = {}) {
  return {
    GitWorkbenchPage: [
      [modal, setModal],
      [deletingId, () => {}],
      [platform, () => {}],
      [username, () => {}],
      ['', () => {}],
      [false, () => {}],
      [false, () => {}],
      ['', () => {}],
    ],
    IssueWorkbench: [
      ['', () => {}],
      ['all', () => {}],
      [0, () => {}],
      [selectedIssueId, () => {}],
      [{ status: 'ready', data, error: '', loadingMore: false, loadMoreError: '', ...issueStateOverrides }, () => {}],
      [countState, () => {}],
      [cloneState, () => {}],
    ],
    IssueDetailPane: [
      [{ status: 'ready', detail: detailItem || data.items[0], error: '' }, () => {}],
    ],
  }
}

function accountSnapshot(extra = []) {
  return {
    status: 'ready', writable: true,
    value: {
      accounts: [
        { id: 'acc-1', platform: 'codeup', username: 'tester' },
        ...extra,
      ],
      selectedAccountId: 'acc-1',
    },
  }
}

test('renders left-right split workbench, Markdown description, total count, and safe Yunxiao link', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()
  const data = issueData()
  const { text, texts, nodes } = render(pageStates(data))

  for (const expected of [
    '修复登录超时', 'EWUX-3759', '处理中', '任务', '项目一', '宋传伟', '周冬伟',
    '任务内容', '把登录超时从', '30s', '60s', '检查网关超时',
    '优先级', '高', '负责人', '参与人',
    '共 1+ 个工作项', '结果可能不完整', '在云效中打开', '任务描述', '其他字段', '更新时间',
  ]) {
    assert.ok(text.includes(expected), `missing rendered text: ${expected}`)
  }
  assert.equal(text.includes('我负责或参与'), false)
  assert.equal(texts.includes('Codeup 工作项'), false)

  // Account tools sit in the bottom-left toolbar rather than the top-right header
  const headerIdx = nodes.findIndex(node => node.tag === 'header')
  const toolbarIdx = nodes.findIndex(node => String(node.props.className).includes('__issueToolbar'))
  const toolbarLeftIdx = nodes.findIndex(node => String(node.props.className).includes('__issueToolbarLeft'))
  const accountToolsIdx = nodes.findIndex(node => String(node.props.className).includes('__accountTools'))
  assert.ok(headerIdx >= 0 && toolbarIdx > headerIdx && toolbarLeftIdx > toolbarIdx && accountToolsIdx > toolbarLeftIdx)

  // Split layout containers
  assert.ok(nodes.some(node => String(node.props.className).includes('__split')))
  assert.ok(nodes.some(node => String(node.props.className).includes('__listPane')))
  assert.ok(nodes.some(node => String(node.props.className).includes('__detailPane')))

  // Markdown rendered as semantic elements (fallback renderer) with zero raw HTML injection
  assert.ok(nodes.some(node => node.tag === 'h2'))
  assert.ok(nodes.some(node => node.tag === 'strong'))
  assert.ok(nodes.some(node => node.tag === 'code'))
  assert.ok(nodes.some(node => node.tag === 'ul'))
  assert.equal(nodes.some(node => Object.hasOwn(node.props, 'dangerouslySetInnerHTML')), false)

  // Header does NOT apply --dsh-frame-top-clearance pushing layout down
  const styleNode = nodes.find(node => node.tag === 'style')
  assert.ok(styleNode)
  assert.equal(text.includes('dsh-frame-top-clearance'), false)

  const links = nodes.filter(node => node.tag === 'a')
  assert.equal(links.length, 1)
  assert.equal(
    links[0].props.href,
    'https://devops.aliyun.com/projex/project/proj-1/task/issue-1',
  )
  assert.equal(links[0].props.target, '_blank')
  assert.equal(links[0].props.rel, 'noopener noreferrer')
})

test('uses DSH native Menu, Modal, and MarkdownText primitives when available', () => {
  const menuCalls = []
  const modalCalls = []
  const markdownCalls = []
  const primitivesMock = {
    Menu: function MockMenu(props) {
      menuCalls.push(props)
      return { type: 'dsh-menu', props, children: [] }
    },
    Modal: function MockModal(props) {
      modalCalls.push(props)
      return { type: 'dsh-modal', props, children: [props.children] }
    },
    MarkdownText: function MockMarkdownText(props) {
      markdownCalls.push(props)
      return { type: 'dsh-markdown', props, children: [props.text] }
    },
  }
  const { render, form } = harness({ primitivesMock })
  form.snapshot = accountSnapshot()
  const data = issueData()
  const { nodes } = render(pageStates(data, { modal: { kind: 'add', accountId: '', returnToList: false } }))

  // Account selector, view mode selector, org selector, project selector, and form platform selector all use DSH native Menu
  assert.equal(menuCalls.length, 5)
  assert.equal(nodes.some(node => node.tag === 'select'), false)
  // Modal uses DSH native Modal
  assert.equal(modalCalls.length, 1)
  assert.equal(modalCalls[0].title, '新增 Git 账户')
  // Markdown description uses DSH native MarkdownText
  assert.equal(markdownCalls.length, 1)
  assert.ok(markdownCalls[0].text.includes('## 任务内容'))
})

test('derives Start/Continue buttons and status badge styles from statusStageId while displaying raw status names', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()
  const items = [
    makeIssue({ id: 'i-todo', title: '待处理任务', statusStageId: '1', status: { name: '待处理', displayName: '待处理', nameEn: 'To Do' } }),
    makeIssue({ id: 'i-custom-open', title: '自定义初始任务', statusStageId: '1', status: { name: '自定义初始态', displayName: '自定义初始态', nameEn: null } }),
    makeIssue({ id: 'i-doing', title: '处理中任务', statusStageId: '2', status: { name: '处理中', displayName: '处理中', nameEn: 'In Progress' } }),
    makeIssue({ id: 'i-selftested', title: '已自测任务', statusStageId: '2', status: { name: '已自测', displayName: '已自测', nameEn: null } }),
    makeIssue({ id: 'i-fixed', title: '已修复缺陷', statusStageId: '3', status: { name: '已修复', displayName: '已修复', nameEn: 'Fixed' } }),
    makeIssue({ id: 'i-done', title: '已完成任务', statusStageId: '4', status: { name: '已完成', displayName: '已完成', nameEn: 'Done' } }),
    makeIssue({ id: 'i-canceled', title: '已取消任务', statusStageId: '5', status: { name: '已取消', displayName: '已取消', nameEn: 'Canceled' } }),
  ]
  const data = issueData({ items, totalCount: items.length, truncated: false })
  const { nodes, text } = render(pageStates(data, {
    selectedIssueId: 'i-fixed',
    detailItem: items[4],
  }))

  for (const label of ['待处理', '自定义初始态', '处理中', '已自测', '已修复', '已完成', '已取消']) {
    assert.ok(text.includes(label), `missing raw status label: ${label}`)
  }

  const actionButtons = nodes.filter(node => node.tag === 'button' && String(node.props.className).includes('__taskActionBtn'))
  assert.deepEqual(
    actionButtons.map(btn => btn.props['data-action']),
    ['start', 'start', 'continue', 'continue'],
  )

  const detailIdx = nodes.findIndex(node => String(node.props.className).includes('__detailHeaderMeta'))
  assert.ok(detailIdx >= 0)
  const listStatusBadges = nodes.slice(0, detailIdx).filter(node =>
    node.tag === 'span'
    && String(node.props.className).includes('__issueBadge')
    && !node.props['data-workitem-kind']
    && !String(node.props.className).includes('__issueBadgeRelation'),
  )
  assert.deepEqual(
    listStatusBadges.map(node => node.props.className),
    [
      'dsh-dev-dashboard__issueBadge',
      'dsh-dev-dashboard__issueBadge',
      'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeActive',
      'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeActive',
      'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeVerify',
      'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeDone',
      'dsh-dev-dashboard__issueBadge',
    ],
  )

  const detailTitleIdx = nodes.findIndex((node, idx) => idx > detailIdx && String(node.props.className).includes('__detailTitle'))
  const detailBadges = nodes.slice(detailIdx, detailTitleIdx).filter(node =>
    node.tag === 'span' && String(node.props.className).includes('__issueBadge'),
  )
  assert.ok(detailBadges.some(node => node.props.className === 'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeVerify'))
})

test('renders distinct workitem type badges for bugs, tasks, and requirements', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()
  const items = [
    makeIssue({ id: 'i-bug', title: '登录报错', categoryId: 'Bug', workitemType: { id: 'type-bug', name: '缺陷' } }),
    makeIssue({ id: 'i-task', title: '接口联调', categoryId: 'Task', workitemType: { id: 'type-task', name: '任务' } }),
    makeIssue({ id: 'i-req', title: '支持扫码', categoryId: 'Req', workitemType: null }),
    makeIssue({ id: 'i-en-bug', title: '空指针异常', categoryId: 'Bug', workitemType: { id: 'type-bug-en', name: 'Bug' } }),
  ]
  const data = issueData({ items, totalCount: items.length, truncated: false })
  const { text, nodes } = render(pageStates(data, { selectedIssueId: 'i-bug' }))

  assert.ok(text.includes('缺陷'))
  assert.ok(text.includes('任务'))
  assert.ok(text.includes('需求'))

  const typeBadges = nodes.filter(node => node.tag === 'span' && node.props['data-workitem-kind'])
  assert.equal(typeBadges.length, 4)
  assert.deepEqual(
    typeBadges.map(node => ({ kind: node.props['data-workitem-kind'], className: node.props.className })),
    [
      { kind: 'bug', className: 'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeTypeBug' },
      { kind: 'task', className: 'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeTypeTask' },
      { kind: 'req', className: 'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeTypeReq' },
      { kind: 'bug', className: 'dsh-dev-dashboard__issueBadge dsh-dev-dashboard__issueBadgeTypeBug' },
    ],
  )
})

test('account management modal lists all Git platform accounts for individual edit and delete', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot([{ id: 'acc-2', platform: 'github', username: 'octocat' }])
  const data = issueData()

  // Toolbar shows manage accounts button without a redundant standalone add button
  const toolbarModalCalls = []
  const closedRender = render(pageStates(data, { setModal: next => toolbarModalCalls.push(next) }))
  assert.ok(closedRender.text.includes('管理账户'))
  assert.equal(closedRender.texts.includes('新增'), false)
  const toolbarManageBtn = closedRender.nodes.find(
    node => node.tag === 'button' && node.props['aria-label'] === '管理账户',
  )
  assert.ok(toolbarManageBtn)
  toolbarManageBtn.props.onClick()
  assert.deepEqual(
    JSON.parse(JSON.stringify(toolbarModalCalls)),
    [{ kind: 'list', accountId: '', returnToList: false }],
  )

  // Account list modal displays all configured accounts
  const listRender = render(pageStates(data, {
    modal: { kind: 'list', accountId: '', returnToList: false },
  }))
  assert.ok(listRender.text.includes('Codeup'))
  assert.ok(listRender.text.includes('tester'))
  assert.ok(listRender.text.includes('GitHub'))
  assert.ok(listRender.text.includes('octocat'))
  const rows = listRender.nodes.filter(node => node.tag === 'li' && String(node.props.className).includes('__accountRow'))
  assert.equal(rows.length, 2)

  // Deleting a specific account shows confirmation inside the modal
  const deleteRender = render(pageStates(data, {
    modal: { kind: 'list', accountId: '', returnToList: false },
    deletingId: 'acc-2',
  }))
  assert.ok(deleteRender.text.includes('删除账户：GitHub · octocat'))
  assert.ok(deleteRender.text.includes('此操作无法撤销'))
  assert.ok(deleteRender.text.includes('确认删除'))

  // Editing an individual account pre-fills that account and treats token as optional
  const editRender = render(pageStates(data, {
    modal: { kind: 'edit', accountId: 'acc-2', returnToList: true },
    platform: 'github',
    username: 'octocat',
  }))
  assert.ok(editRender.text.includes('编辑 Git 账户'))
  assert.ok(editRender.text.includes('返回列表'))
  assert.ok(editRender.text.includes('保存修改'))
  const tokenInputs = editRender.nodes.filter(node => node.tag === 'input' && node.props.type === 'password')
  assert.equal(tokenInputs.length, 1)
  assert.equal(tokenInputs[0].props.required, false)
  const usernameInput = editRender.nodes.find(node => node.tag === 'input' && node.props.type === 'text')
  assert.equal(usernameInput.props.value, 'octocat')
})

test('empty state without accounts unifies on manage accounts modal', () => {
  const { render, form } = harness()
  form.snapshot = {
    status: 'ready', writable: true,
    value: { accounts: [], selectedAccountId: '' },
  }
  const emptyModalCalls = []
  const emptyRender = render(pageStates(issueData(), { setModal: next => emptyModalCalls.push(next) }))
  assert.ok(emptyRender.text.includes('还没有 Git 账户'))
  assert.ok(emptyRender.text.includes('管理账户'))
  assert.equal(emptyRender.texts.includes('新增 Git 账户'), false)
  assert.equal(emptyRender.texts.includes('新增'), false)
  const emptyManageBtn = emptyRender.nodes.find(
    node => node.tag === 'button' && node.props['aria-label'] === '管理账户',
  )
  assert.ok(emptyManageBtn)
  emptyManageBtn.props.onClick()
  assert.deepEqual(
    JSON.parse(JSON.stringify(emptyModalCalls)),
    [{ kind: 'list', accountId: '', returnToList: false }],
  )

  // Opening the manage accounts modal when empty shows the empty list state and add action inside
  const listModalCalls = []
  const emptyListRender = render(pageStates(issueData(), {
    modal: { kind: 'list', accountId: '', returnToList: false },
    setModal: next => listModalCalls.push(next),
  }))
  assert.ok(emptyListRender.text.includes('管理 Git 账户'))
  assert.ok(emptyListRender.text.includes('当前没有已配置的 Git 账户。'))
  assert.ok(emptyListRender.text.includes('新增 Git 账户'))
  const addInModalBtn = emptyListRender.nodes.find(
    node => node.tag === 'button'
      && node.props.className === 'dsh-dev-dashboard__button'
      && typeof node.props.onClick === 'function',
  )
  assert.ok(addInModalBtn)
  addInModalBtn.props.onClick()
  assert.deepEqual(
    JSON.parse(JSON.stringify(listModalCalls)),
    [{ kind: 'add', accountId: '', returnToList: true }],
  )
})

test('encodes every Yunxiao URL segment, maps categories, and shows unsupported notice for other platforms', () => {
  const { render, form } = harness()
  const data = issueData({
    projects: [{ id: 'proj/../bad', name: '项目一' }],
  })
  data.items[0].id = 'issue/../evil?x=1'
  data.items[0].space = { id: 'proj/../bad', name: '项目一' }

  form.snapshot = accountSnapshot()
  const encoded = render(pageStates(data, { selectedIssueId: 'issue/../evil?x=1' }))
  const link = encoded.nodes.find(node => node.tag === 'a')
  assert.ok(link)
  assert.equal(
    link.props.href,
    'https://devops.aliyun.com/projex/project/proj%2F..%2Fbad/task/issue%2F..%2Fevil%3Fx%3D1',
  )
  assert.equal(link.props.href.includes('../'), false)
  assert.equal(link.props.href.includes('?x=1'), false)

  for (const [categoryId, expectedPath] of [['Req', 'req'], ['Bug', 'bug'], ['Task', 'task']]) {
    const typedData = issueData({ items: [makeIssue({ categoryId })] })
    const typedLink = render(pageStates(typedData)).nodes.find(node => node.tag === 'a')
    assert.equal(
      typedLink?.props.href,
      `https://devops.aliyun.com/projex/project/proj-1/${expectedPath}/issue-1`,
    )
  }

  const unknownCategoryData = issueData({
    items: [makeIssue({ categoryId: '../../evil', workitemType: { id: 'custom', name: '自定义' } })],
  })
  assert.equal(render(pageStates(unknownCategoryData)).nodes.some(node => node.tag === 'a'), false)

  form.snapshot = {
    status: 'ready', writable: true,
    value: {
      accounts: [{ id: 'acc-2', platform: 'gitlab', username: 'tester' }],
      selectedAccountId: 'acc-2',
    },
  }
  const unsupported = render(pageStates(data))
  assert.ok(unsupported.text.includes('该平台尚未接入 Issue 获取'))
  assert.ok(unsupported.text.includes('管理账户'))
  assert.ok(unsupported.nodes.some(node => String(node.props.className).includes('__accountTools')))
  assert.equal(unsupported.nodes.some(node => node.tag === 'a'), false)
})

test('renders GitHub issue workbench with owner/repository filters, labels, and safe GitHub links', () => {
  const { render, form } = harness()
  form.snapshot = {
    status: 'ready',
    writable: true,
    value: {
      accounts: [{ id: 'acc-gh', platform: 'github', username: 'octocat' }],
      selectedAccountId: 'acc-gh',
    },
  }
  const ghIssue = makeIssue({
    id: 'octocat/my-repo#12',
    organizationId: 'octocat',
    title: 'Add dark mode',
    subject: 'Add dark mode',
    serialNumber: '#12',
    status: { id: 'open', name: 'Open', displayName: 'Open', nameEn: 'Open' },
    statusStageId: '1',
    categoryId: 'Req',
    workitemType: { id: 'req', name: 'Feature' },
    space: { id: 'octocat/my-repo', name: 'octocat/my-repo' },
    labels: [{ id: '1', name: 'enhancement' }, { id: '2', name: 'ui' }],
    webUrl: 'https://github.com/octocat/my-repo/issues/12',
    relations: ['participant'],
  })
  const ghData = issueData({
    organizations: [{ id: 'octocat', name: 'octocat' }],
    projects: [{ id: 'octocat/my-repo', name: 'octocat/my-repo' }],
    selectedOrganizationId: 'all',
    selectedProjectId: 'all',
    items: [ghIssue],
    totalCount: 1,
    truncated: false,
  })
  const rendered = render(pageStates(ghData, {
    selectedIssueId: 'octocat/my-repo#12',
    detailItem: ghIssue,
  }))

  for (const expected of [
    '全部所有者', '全部仓库', 'Add dark mode', '#12', 'Open', 'octocat/my-repo',
    '共 1 个 Issue', '在 GitHub 中打开', '仓库', '标签', 'enhancement、ui', '开始',
  ]) {
    assert.ok(rendered.text.includes(expected), `missing rendered GitHub text: ${expected}`)
  }
  assert.equal(rendered.text.includes('该平台尚未接入 Issue 获取'), false)

  const links = rendered.nodes.filter(node => node.tag === 'a')
  assert.equal(links.length, 1)
  assert.equal(links[0].props.href, 'https://github.com/octocat/my-repo/issues/12')

  // Reject non-GitHub URLs on GitHub accounts
  const evilIssue = { ...ghIssue, webUrl: 'https://evil.example/phish' }
  const evilRender = render(pageStates(issueData({ ...ghData, items: [evilIssue] }), {
    selectedIssueId: evilIssue.id,
    detailItem: evilIssue,
  }))
  assert.equal(evilRender.nodes.some(node => node.tag === 'a'), false)
})

test('renders total statistical count and pagination footer states', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()

  const moreData = issueData({
    items: Array.from({ length: 20 }, (_, i) => makeIssue({ id: `issue-${i + 1}`, title: `任务 ${i + 1}` })),
    totalCount: null,
    hasMore: true,
    nextCursor: { projectIndex: 0, page: 1, offset: 20, anchorId: 'issue-20' },
    truncated: false,
  })

  // Total count ready while partially loaded
  const countedRender = render(pageStates(moreData, {
    selectedIssueId: 'issue-1',
    countState: { status: 'ready', total: 86, truncated: false },
  }))
  assert.ok(countedRender.text.includes('共 86 个工作项（已加载 20）'))
  assert.ok(countedRender.text.includes('加载更多'))
  assert.ok(countedRender.nodes.some(node => String(node.props.className).includes('__loadMoreSentinel')))

  // While background count is still loading
  const countingRender = render(pageStates(moreData, {
    selectedIssueId: 'issue-1',
    countState: { status: 'loading', total: null, truncated: false },
  }))
  assert.ok(countingRender.text.includes('正在统计总数…'))

  // Loading more & error states
  const loadingMoreRender = render(pageStates(moreData, {
    selectedIssueId: 'issue-1',
    issueStateOverrides: { loadingMore: true },
  }))
  assert.ok(loadingMoreRender.text.includes('正在加载更多工作项…'))

  const errorMoreRender = render(pageStates(moreData, {
    selectedIssueId: 'issue-1',
    issueStateOverrides: { loadMoreError: '分页加载失败' },
  }))
  assert.ok(errorMoreRender.text.includes('分页加载失败'))
  assert.ok(errorMoreRender.text.includes('重试'))

  // All loaded
  const endData = issueData({ hasMore: false, nextCursor: null, totalCount: 1, truncated: false })
  const endRender = render(pageStates(endData, { selectedIssueId: 'issue-1' }))
  assert.ok(endRender.text.includes('共 1 个工作项'))
  assert.ok(endRender.text.includes('已加载全部工作项'))
  assert.equal(endRender.text.includes('加载更多'), false)
})

test('IssueWorkbench queries 20 items, fetches background total count, and loads next page on scroll', async () => {
  const rpcCalls = []
  const page1Items = Array.from({ length: 20 }, (_, i) => makeIssue({
    id: `issue-${i + 1}`,
    title: `工作项 ${i + 1}`,
  }))
  const page2Items = [
    makeIssue({ id: 'issue-20', title: '工作项 20', relations: ['participant'] }),
    ...Array.from({ length: 5 }, (_, i) => makeIssue({
      id: `issue-${21 + i}`,
      title: `工作项 ${21 + i}`,
    })),
  ]

  let definition
  const observers = []
  class FakeIntersectionObserver {
    constructor(callback) {
      this.callback = callback
      this.observed = []
      observers.push(this)
    }
    observe(target) { this.observed.push(target) }
    disconnect() {}
  }
  const fakeWindow = {
    __ModuleLoader__: { load(value) { definition = value } },
    innerHeight: 800,
    addEventListener() {},
    removeEventListener() {},
  }
  const context = {
    window: fakeWindow,
    IntersectionObserver: FakeIntersectionObserver,
    console, AbortController, Intl, Date, URL,
  }
  vm.runInNewContext(source, context)

  const stateSlots = []
  const refSlots = []
  const effectSlots = []
  let stateIdx = 0
  let refIdx = 0
  let effectIdx = 0
  let pendingEffects = []

  let scheduled = false
  function scheduleRerender() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      rerender()
    })
  }

  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const idx = stateIdx++
      if (!(idx in stateSlots)) {
        stateSlots[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setState = (updater) => {
        stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
        scheduleRerender()
      }
      return [stateSlots[idx], setState]
    },
    useRef(initial) {
      const idx = refIdx++
      if (!(idx in refSlots)) refSlots[idx] = { current: initial }
      return refSlots[idx]
    },
    useCallback(fn) { return fn },
    useEffect(effect, deps) {
      const idx = effectIdx++
      const prev = effectSlots[idx]
      const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
      if (changed) {
        pendingEffects.push({ idx, effect, deps })
      }
    },
    useSyncExternalStore(subscribe, getSnapshot) { return getSnapshot() },
    useId() { return 'test-id' },
  }

  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
    throw new Error(`Unexpected require: ${name}`)
  })
  const registrations = []
  const rpc = {
    async call(_channel, endpoint, payload) {
      rpcCalls.push({ endpoint, payload })
      if (endpoint === 'load' && !payload.cursor) {
        return {
          ok: true,
          value: issueData({
            items: page1Items,
            totalCount: null,
            hasMore: true,
            nextCursor: { projectIndex: 0, page: 1, offset: 20, anchorId: 'issue-20' },
          }),
        }
      }
      if (endpoint === 'count') {
        return {
          ok: true,
          value: { total: 25, assigned: 20, participant: 5, truncated: false },
        }
      }
      if (endpoint === 'load' && payload.cursor) {
        return {
          ok: true,
          value: issueData({
            items: page2Items,
            totalCount: null,
            hasMore: false,
            nextCursor: null,
          }),
        }
      }
      throw new Error(`Unexpected RPC: ${endpoint}`)
    },
  }
  const ctx = {
    effect(setup) { return setup() },
    locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
    configForms: { get: () => ({ getSnapshot: () => accountSnapshot(), subscribe: () => () => {} }) },
    remote: { credentials: {} },
    connection: { rpc },
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
    slots: {
      inject(_owner, setup) { return setup() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  }
  plugin.apply(ctx)
  const main = registrations.find(item => item.options.name === 'main')

  function findIssueWorkbench(node) {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findIssueWorkbench(child)
        if (found) return found
      }
      return null
    }
    if (typeof node.type === 'function' && node.type.name === 'IssueWorkbench') return node
    if (typeof node.type === 'function') return findIssueWorkbench(node.type({ ...node.props, children: node.children }))
    return findIssueWorkbench(node.children)
  }

  const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
  const workbenchNode = findIssueWorkbench(mainTree)
  const IssueWorkbench = workbenchNode.type
  const workbenchProps = workbenchNode.props

  function attachRefs(node) {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) { node.forEach(attachRefs); return }
    if (node.props?.ref && typeof node.props.ref === 'object') {
      node.props.ref.current = {
        closest: () => null,
        getBoundingClientRect: () => ({ top: 1200, bottom: 1201 }),
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(attachRefs)
  }

  function rerender() {
    stateIdx = 0
    refIdx = 0
    effectIdx = 0
    pendingEffects = []
    const tree = IssueWorkbench(workbenchProps)
    attachRefs(tree)
    const effectsToRun = pendingEffects
    pendingEffects = []
    for (const item of effectsToRun) {
      effectSlots[item.idx]?.cleanup?.()
      effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
      const cleanup = item.effect()
      effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
    }
  }

  rerender()
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.equal(rpcCalls.length, 2)
  assert.equal(rpcCalls[0].endpoint, 'load')
  assert.equal(rpcCalls[0].payload.pageSize, 20)
  assert.equal(rpcCalls[1].endpoint, 'count')
  assert.equal(stateSlots[3], 'issue-1') // auto-selected first item
  assert.equal(stateSlots[4].data.items.length, 20)
  assert.equal(stateSlots[5].total, 25) // background total count resolved
  assert.ok(observers.length >= 1)

  // Trigger scroll intersection at the bottom sentinel on the latest active observer.
  observers.at(-1).callback([{ isIntersecting: true }])
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.equal(rpcCalls.length, 3)
  assert.equal(rpcCalls[2].endpoint, 'load')
  assert.deepEqual(rpcCalls[2].payload.cursor, { projectIndex: 0, page: 1, offset: 20, anchorId: 'issue-20' })
  assert.equal(stateSlots[4].data.items.length, 25)
  assert.deepEqual(
    Array.from(stateSlots[4].data.items.find(item => item.id === 'issue-20').relations),
    ['assigned', 'participant'],
  )
  assert.equal(stateSlots[4].data.hasMore, false)
})

test('renders TaskCloneModal for empty repositories and multi-repo clone results', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()
  const issue = makeIssue({ id: 'issue-start', statusStageId: '1', serialNumber: 'PROJ-10' })
  const data = issueData({ items: [issue], totalCount: 1, truncated: false })

  const emptyModal = render(pageStates(data, {
    selectedIssueId: 'issue-start',
    cloneState: {
      status: 'empty',
      issue,
      actionKind: 'start',
      baseDir: '/Users/tester/project',
      results: [],
      error: '',
    },
  }))
  assert.ok(emptyModal.text.includes('开始任务 · PROJ-10'))
  assert.ok(emptyModal.text.includes('该任务没有关联仓库，请先去关联。'))

  const doneModal = render(pageStates(data, {
    selectedIssueId: 'issue-start',
    cloneState: {
      status: 'done',
      issue,
      actionKind: 'continue',
      baseDir: '/Users/tester/project',
      results: [
        {
          name: 'repo-one',
          path: 'repo-one',
          targetDir: '/Users/tester/project/worktrees/repo-one/feat-issue-start',
          status: 'cloned',
          branch: 'feat/issue-start',
          baseBranch: 'feature/base',
          worktree: true,
          worktreeCreated: true,
          error: '',
        },
        { name: 'repo-two', path: 'repo-two', targetDir: '/Users/tester/project/repo-two', status: 'exists', error: '' },
      ],
      error: '',
    },
  }))
  assert.ok(doneModal.text.includes('继续任务 · PROJ-10'))
  assert.ok(doneModal.text.includes('目标目录：/Users/tester/project'))
  assert.ok(doneModal.text.includes('repo-one'))
  assert.ok(doneModal.text.includes('已创建任务 worktree'))
  assert.ok(doneModal.text.includes('开发分支：feature/base → feat/issue-start'))
  assert.ok(doneModal.text.includes('repo-two'))
  assert.ok(doneModal.text.includes('已存在，已跳过'))
})

test('clicking Start or Continue selects the issue and triggers cloneRepos RPC', async () => {
  const rpcCalls = []
  const startIssue = makeIssue({ id: 'issue-start', serialNumber: 'TASK-START', title: '待开始任务', statusStageId: '1' })
  const continueIssue = makeIssue({ id: 'issue-continue', serialNumber: 'TASK-CONT', title: '进行中任务', statusStageId: '2', categoryId: 'Bug', workitemType: { id: 'bug', name: '缺陷' } })

  let definition
  const context = {
    window: {
      __ModuleLoader__: { load(value) { definition = value } },
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {},
    },
    console, AbortController, Intl, Date, URL,
  }
  vm.runInNewContext(source, context)

  const stateSlots = []
  const refSlots = []
  const effectSlots = []
  let stateIdx = 0
  let refIdx = 0
  let effectIdx = 0
  let pendingEffects = []
  let latestTree = null

  let scheduled = false
  function scheduleRerender() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      rerender()
    })
  }

  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const idx = stateIdx++
      if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
      const setState = (updater) => {
        stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
        scheduleRerender()
      }
      return [stateSlots[idx], setState]
    },
    useRef(initial) {
      const idx = refIdx++
      if (!(idx in refSlots)) refSlots[idx] = { current: initial }
      return refSlots[idx]
    },
    useCallback(fn) { return fn },
    useEffect(effect, deps) {
      const idx = effectIdx++
      const prev = effectSlots[idx]
      const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
      if (changed) pendingEffects.push({ idx, effect, deps })
    },
    useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
    useId() { return 'test-id' },
  }

  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
    throw new Error(`Unexpected require: ${name}`)
  })
  const registrations = []
  const rpc = {
    async call(_channel, endpoint, payload) {
      rpcCalls.push({ endpoint, payload })
      if (endpoint === 'load') {
        return {
          ok: true,
          value: issueData({ items: [startIssue, continueIssue], totalCount: 2, hasMore: false, truncated: false }),
        }
      }
      if (endpoint === 'detail') {
        return {
          ok: true,
          value: makeIssue({
            id: payload.issueId,
            description: '完整描述：把登录超时改为 60s',
          }),
        }
      }
      if (endpoint === 'cloneRepos') {
        if (payload.issueId === 'issue-start') {
          return { ok: true, value: { empty: true, baseDir: '/Users/tester/project', results: [] } }
        }
        return {
          ok: true,
          value: {
            empty: false,
            baseDir: '/Users/tester/project',
            results: [{ name: 'app-repo', path: 'app-repo', targetDir: '/Users/tester/project/app-repo', status: 'cloned', error: '' }],
          },
        }
      }
      throw new Error(`Unexpected RPC: ${endpoint}`)
    },
  }
  const createdWorkspaces = []
  const openedWorkspaces = []
  let workspaceOpenError = null
  const workspaces = {
    async create(input) {
      createdWorkspaces.push(input)
      return { workspaceId: `ws-${createdWorkspaces.length}`, path: input.path, title: input.path }
    },
  }
  const uiWorkspace = {
    async openWorkspace(workspaceId) {
      openedWorkspaces.push(workspaceId)
      if (workspaceOpenError) throw workspaceOpenError
    },
  }
  const sessionCalls = { create: [], prompt: [] }
  const sessionRemote = {
    async create(request) {
      sessionCalls.create.push(request)
      return { ok: true, value: { sessionId: 'sess-1' } }
    },
    async prompt(request) {
      sessionCalls.prompt.push(request)
      return { ok: true, value: { accepted: true } }
    },
  }
  plugin.apply({
    effect(setup) { return setup() },
    locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
    configForms: {
      get: () => ({
        getSnapshot: () => ({
          ...accountSnapshot(),
          value: { ...accountSnapshot().value, autoPrompt: { confirmBeforeSend: false } },
        }),
        subscribe: () => () => {},
      }),
    },
    remote: { credentials: {}, session: sessionRemote },
    connection: { rpc },
    workspaces,
    uiWorkspace,
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
    slots: {
      inject(_owner, setup) { return setup() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  })

  const main = registrations.find(item => item.options.name === 'main')
  function findIssueWorkbench(node) {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findIssueWorkbench(child)
        if (found) return found
      }
      return null
    }
    if (typeof node.type === 'function' && node.type.name === 'IssueWorkbench') return node
    if (typeof node.type === 'function') return findIssueWorkbench(node.type({ ...node.props, children: node.children }))
    return findIssueWorkbench(node.children)
  }
  const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
  const workbenchNode = findIssueWorkbench(mainTree)
  const IssueWorkbench = workbenchNode.type
  const workbenchProps = workbenchNode.props

  function collectButtons(node, list = []) {
    if (!node || typeof node !== 'object') return list
    if (Array.isArray(node)) { node.forEach(child => collectButtons(child, list)); return list }
    if (typeof node.type === 'function') {
      if (node.type.name === 'IssueListItem') {
        collectButtons(node.type({ ...node.props, children: node.children }), list)
      }
      return list
    }
    if (node.type === 'button' && String(node.props?.className).includes('__taskActionBtn')) {
      list.push(node)
    }
    if (Array.isArray(node.children)) node.children.forEach(child => collectButtons(child, list))
    return list
  }

  function rerender() {
    stateIdx = 0
    refIdx = 0
    effectIdx = 0
    pendingEffects = []
    latestTree = IssueWorkbench(workbenchProps)
    const effectsToRun = pendingEffects
    pendingEffects = []
    for (const item of effectsToRun) {
      effectSlots[item.idx]?.cleanup?.()
      effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
      const cleanup = item.effect()
      effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
    }
  }

  rerender()
  await new Promise(resolve => setTimeout(resolve, 25))

  const buttons = collectButtons(latestTree)
  assert.equal(buttons.length, 2)

  buttons[0].props.onClick({ stopPropagation() {} })
  await new Promise(resolve => setTimeout(resolve, 25))
  assert.equal(stateSlots[3], 'issue-start')
  assert.equal(stateSlots[6].status, 'empty')
  assert.equal(createdWorkspaces.length, 0)
  assert.equal(openedWorkspaces.length, 0)

  buttons[1].props.onClick({ stopPropagation() {} })
  await new Promise(resolve => setTimeout(resolve, 25))
  assert.equal(stateSlots[3], 'issue-continue')
  assert.equal(stateSlots[6].status, 'idle')
  assert.deepEqual(JSON.parse(JSON.stringify(createdWorkspaces)), [
    { path: '/Users/tester/project/app-repo' },
  ])
  assert.deepEqual(openedWorkspaces, ['ws-1'])
  assert.equal(sessionCalls.create.length, 1)
  assert.deepEqual(JSON.parse(JSON.stringify(sessionCalls.create[0])), { workspaceId: 'ws-1' })
  assert.equal(sessionCalls.prompt.length, 1)
  const promptRequest = sessionCalls.prompt[0]
  assert.equal(promptRequest.sessionId, 'sess-1')
  assert.equal(promptRequest.mode, 'queue')
  const promptText = promptRequest.content[0].text
  assert.match(promptText, /Matt Pocock Skills/)
  assert.match(promptText, /\.scratch\//)
  assert.match(promptText, /\/implement/)
  assert.match(promptText, /不要使用 \/implement-spec/)
  assert.match(promptText, /不要自动领取或开启/)
  assert.match(promptText, /\/prototype/)
  assert.match(promptText, /\/handoff/)
  assert.match(promptText, /\/retro/)
  assert.match(promptText, /修复登录超时/)
  assert.match(promptText, /完整描述：把登录超时改为 60s/)

  workspaceOpenError = new Error('workspace busy')
  buttons[1].props.onClick({ stopPropagation() {} })
  await new Promise(resolve => setTimeout(resolve, 25))
  assert.equal(stateSlots[6].status, 'done')
  assert.equal(stateSlots[6].results[0].path, 'app-repo')
  assert.ok(stateSlots[6].error.includes('workspace busy'))
  assert.equal(sessionCalls.create.length, 1)

  const cloneCalls = rpcCalls.filter(call => call.endpoint === 'cloneRepos')
  assert.deepEqual(JSON.parse(JSON.stringify(cloneCalls.map(call => call.payload))), [
    { accountId: 'acc-1', organizationId: 'org-1', issueId: 'issue-start', worktreeBranch: 'feat/TASK-START' },
    { accountId: 'acc-1', organizationId: 'org-1', issueId: 'issue-continue', worktreeBranch: 'bug/TASK-CONT' },
    { accountId: 'acc-1', organizationId: 'org-1', issueId: 'issue-continue', worktreeBranch: 'bug/TASK-CONT' },
  ])
})

test('places view mode selector between account selector and manage accounts button, and renders repository view with clone button and workspace prompt', () => {
  const { render, form } = harness()
  form.snapshot = {
    status: 'ready',
    writable: true,
    value: {
      accounts: [
        { id: 'acc-gh', platform: 'github', username: 'octocat' },
        { id: 'acc-cu', platform: 'codeup', username: 'tester' },
      ],
      selectedAccountId: 'acc-gh',
    },
  }

  const repo = {
    id: 'octocat/demo-app',
    organizationId: 'octocat',
    name: 'demo-app',
    path: 'demo-app',
    pathWithNamespace: 'octocat/demo-app',
    fullName: 'octocat/demo-app',
    owner: 'octocat',
    description: 'Demo application repo',
    visibility: 'private',
    archived: false,
    isFork: false,
    defaultBranch: 'main',
    language: 'TypeScript',
    starCount: 7,
    forkCount: 2,
    openIssuesCount: 4,
    httpUrl: 'https://github.com/octocat/demo-app.git',
    sshUrl: 'git@github.com:octocat/demo-app.git',
    webUrl: 'https://github.com/octocat/demo-app',
    gmtCreate: '2026-01-01T00:00:00.000Z',
    gmtModified: '2026-11-20T12:00:00.000Z',
  }
  const repoData = {
    user: { id: '1', username: 'octocat' },
    organizations: [{ id: 'octocat', name: 'octocat' }],
    selectedOrganizationId: 'all',
    items: [repo],
    totalCount: 1,
    page: 1,
    hasMore: false,
    nextPage: null,
    truncated: false,
  }

  const viewModeChanges = []
  const rendered = render({
    GitWorkbenchPage: [
      [{ kind: 'closed', accountId: '', returnToList: false }, () => {}],
      ['', () => {}],
      ['github', () => {}],
      ['', () => {}],
      ['', () => {}],
      [false, () => {}],
      [false, () => {}],
      ['', () => {}],
      ['repos', next => viewModeChanges.push(next)],
    ],
    RepoWorkbench: [
      ['', () => {}],
      ['', () => {}],
      ['', () => {}],
      [0, () => {}],
      ['octocat/demo-app', () => {}],
      [{ status: 'ready', data: repoData, error: '', loadingMore: false, loadMoreError: '' }, () => {}],
      [{
        status: 'done',
        repo,
        baseDir: '/Users/tester/project',
        results: [{
          name: 'demo-app',
          path: 'demo-app',
          targetDir: '/Users/tester/project/demo-app',
          status: 'cloned',
          error: '',
        }],
        error: '',
      }, () => {}],
    ],
  })

  // Check exact ordering inside accountTools: accountSelect -> viewModeSelect -> manageAccounts button
  const accountSelectIdx = rendered.nodes.findIndex(node => String(node.props.className).includes('__accountSelect'))
  const viewModeSelectIdx = rendered.nodes.findIndex(node => String(node.props.className).includes('__viewModeSelect'))
  const manageBtnIdx = rendered.nodes.findIndex(node => node.tag === 'button' && node.props['aria-label'] === '管理账户')
  assert.ok(accountSelectIdx >= 0 && viewModeSelectIdx > accountSelectIdx && manageBtnIdx > viewModeSelectIdx)

  // View mode options include 查看任务 and 查看仓库
  const viewModeNode = rendered.nodes[viewModeSelectIdx]
  assert.equal(viewModeNode.props.value, 'repos')
  assert.ok(rendered.text.includes('查看任务'))
  assert.ok(rendered.text.includes('查看仓库'))
  viewModeNode.props.onChange({ target: { value: 'tasks' } })
  assert.deepEqual(viewModeChanges, ['tasks'])

  // Repo list, detail pane, clone button, and external link
  for (const expected of [
    'demo-app', 'octocat/demo-app', '私有', 'TypeScript', 'main',
    'Demo application repo', '克隆到本地', '在 GitHub 中打开',
    '共 1 个仓库', 'https://github.com/octocat/demo-app.git',
    '克隆仓库 · octocat/demo-app', '仓库已克隆到本地。',
  ]) {
    assert.ok(rendered.text.includes(expected), `missing rendered repo text: ${expected}`)
  }

  const cloneBtn = rendered.nodes.find(node => node.tag === 'button' && node.props['data-action'] === 'clone-repo')
  assert.ok(cloneBtn)
  const link = rendered.nodes.find(node => node.tag === 'a')
  assert.equal(link?.props.href, 'https://github.com/octocat/demo-app')
})

test('RepoWorkbench clones selected repo, prompts to create workspace, and creates/opens workspace on confirm', async () => {
  const rpcCalls = []
  const createdWorkspaces = []
  const openedWorkspaces = []
  const repoA = {
    id: '101',
    organizationId: 'org-1',
    name: 'backend',
    path: 'backend',
    pathWithNamespace: 'org-1/backend',
    fullName: 'org-1/backend',
    owner: 'org-1',
    description: 'Backend service',
    visibility: 'private',
    archived: false,
    isFork: false,
    defaultBranch: 'main',
    httpUrl: 'https://codeup.aliyun.com/org-1/backend.git',
    sshUrl: 'git@codeup.aliyun.com:org-1/backend.git',
    webUrl: 'https://codeup.aliyun.com/org-1/backend',
    gmtCreate: '2026-01-01T00:00:00.000Z',
    gmtModified: '2026-11-20T12:00:00.000Z',
  }

  let definition
  const context = {
    window: {
      __ModuleLoader__: { load(value) { definition = value } },
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {},
    },
    console, AbortController, Intl, Date, URL, setTimeout, clearTimeout,
  }
  vm.runInNewContext(source, context)

  const stateSlots = []
  const refSlots = []
  const effectSlots = []
  let stateIdx = 0
  let refIdx = 0
  let effectIdx = 0
  let pendingEffects = []
  let latestTree = null

  let scheduled = false
  function scheduleRerender() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      rerender()
    })
  }

  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const idx = stateIdx++
      if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
      const setState = (updater) => {
        stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
        scheduleRerender()
      }
      return [stateSlots[idx], setState]
    },
    useRef(initial) {
      const idx = refIdx++
      if (!(idx in refSlots)) refSlots[idx] = { current: initial }
      return refSlots[idx]
    },
    useCallback(fn) { return fn },
    useEffect(effect, deps) {
      const idx = effectIdx++
      const prev = effectSlots[idx]
      const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
      if (changed) pendingEffects.push({ idx, effect, deps })
    },
    useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
    useId() { return 'test-id' },
  }

  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
    throw new Error(`Unexpected require: ${name}`)
  })

  const registrations = []
  const rpc = {
    async call(_channel, endpoint, payload) {
      rpcCalls.push({ endpoint, payload })
      if (endpoint === 'listRepos') {
        return {
          ok: true,
          value: {
            user: { id: 'u1', username: 'tester' },
            organizations: [{ id: 'org-1', name: '我的组织' }],
            selectedOrganizationId: 'org-1',
            items: [repoA],
            totalCount: 1,
            page: 1,
            hasMore: false,
            nextPage: null,
            truncated: false,
          },
        }
      }
      if (endpoint === 'cloneRepo') {
        return {
          ok: true,
          value: {
            empty: false,
            baseDir: '/Users/tester/project',
            results: [{
              name: 'backend',
              path: 'backend',
              targetDir: '/Users/tester/project/backend',
              status: 'cloned',
              error: '',
            }],
          },
        }
      }
      throw new Error(`Unexpected RPC: ${endpoint}`)
    },
  }
  const workspaces = {
    async create(input) {
      createdWorkspaces.push(input)
      return { workspaceId: `ws-${createdWorkspaces.length}`, path: input.path }
    },
  }
  const uiWorkspace = {
    async openWorkspace(id) {
      openedWorkspaces.push(id)
    },
  }

  plugin.apply({
    effect(setup) { return setup() },
    locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
    configForms: { get: () => ({ getSnapshot: () => accountSnapshot(), subscribe: () => () => {} }) },
    remote: { credentials: {} },
    connection: { rpc },
    workspaces,
    uiWorkspace,
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
    slots: {
      inject(_owner, setup) { return setup() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  })

  const main = registrations.find(item => item.options.name === 'main')
  // Render GitWorkbenchPage once with viewMode='repos' to extract RepoWorkbench
  let pageSlotIdx = 0
  const savedUseState = React.useState
  React.useState = (initial) => {
    const idx = pageSlotIdx++
    if (idx === 8) return ['repos', () => {}]
    return [typeof initial === 'function' ? initial() : initial, () => {}]
  }
  function findRepoWorkbench(node) {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findRepoWorkbench(child)
        if (found) return found
      }
      return null
    }
    if (typeof node.type === 'function' && node.type.name === 'RepoWorkbench') return node
    if (typeof node.type === 'function') return findRepoWorkbench(node.type({ ...node.props, children: node.children }))
    return findRepoWorkbench(node.children)
  }
  const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
  const workbenchNode = findRepoWorkbench(mainTree)
  assert.ok(workbenchNode)
  React.useState = savedUseState

  const RepoWorkbench = workbenchNode.type
  const workbenchProps = workbenchNode.props

  function collectTree(node, acc = { buttons: [], texts: [] }) {
    if (node === null || node === undefined || node === false || node === true) return acc
    if (Array.isArray(node)) { node.forEach(child => collectTree(child, acc)); return acc }
    if (typeof node === 'string' || typeof node === 'number') { acc.texts.push(String(node)); return acc }
    if (typeof node !== 'object') return acc
    if (typeof node.type === 'function') {
      collectTree(node.type({ ...node.props, children: node.children }), acc)
      return acc
    }
    if (node.type === 'button') acc.buttons.push(node)
    if (node.props?.footer) collectTree(node.props.footer, acc)
    if (Array.isArray(node.children)) node.children.forEach(child => collectTree(child, acc))
    return acc
  }

  function rerender() {
    stateIdx = 0
    refIdx = 0
    effectIdx = 0
    pendingEffects = []
    latestTree = RepoWorkbench(workbenchProps)
    const effectsToRun = pendingEffects
    pendingEffects = []
    for (const item of effectsToRun) {
      effectSlots[item.idx]?.cleanup?.()
      effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
      const cleanup = item.effect()
      effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
    }
  }

  rerender()
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.equal(rpcCalls.length, 1)
  assert.equal(rpcCalls[0].endpoint, 'listRepos')

  // Click "克隆到本地" button
  let snapshotTree = collectTree(latestTree)
  const cloneBtn = snapshotTree.buttons.find(btn => btn.props?.['data-action'] === 'clone-repo')
  assert.ok(cloneBtn)
  cloneBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 25))

  // Must call cloneRepo and NOT auto-create workspace yet; instead prompt user
  assert.equal(rpcCalls.length, 2)
  assert.equal(rpcCalls[1].endpoint, 'cloneRepo')
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCalls[1].payload)), {
    accountId: 'acc-1',
    organizationId: 'org-1',
    repositoryId: '101',
  })
  assert.equal(createdWorkspaces.length, 0)
  assert.equal(openedWorkspaces.length, 0)

  snapshotTree = collectTree(latestTree)
  assert.ok(snapshotTree.texts.join(' ').includes('是否创建该仓库的工作区？'))
  const dismissBtn = snapshotTree.buttons.find(btn => btn.props?.['data-action'] === 'dismiss-workspace')
  const confirmBtn = snapshotTree.buttons.find(btn => btn.props?.['data-action'] === 'confirm-workspace')
  assert.ok(dismissBtn)
  assert.ok(confirmBtn)

  // Clicking "否" keeps the local clone only without creating a workspace
  dismissBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 25))
  assert.equal(stateSlots[6].status, 'idle')
  assert.equal(createdWorkspaces.length, 0)
  assert.equal(openedWorkspaces.length, 0)

  // Clone again and click "是" to create and open the workspace
  snapshotTree = collectTree(latestTree)
  snapshotTree.buttons.find(btn => btn.props?.['data-action'] === 'clone-repo').props.onClick()
  await new Promise(resolve => setTimeout(resolve, 25))
  snapshotTree = collectTree(latestTree)
  snapshotTree.buttons.find(btn => btn.props?.['data-action'] === 'confirm-workspace').props.onClick()
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.deepEqual(JSON.parse(JSON.stringify(createdWorkspaces)), [
    { path: '/Users/tester/project/backend' },
  ])
  assert.deepEqual(openedWorkspaces, ['ws-1'])
  assert.equal(stateSlots[6].status, 'idle')
})

test('view mode dropdown includes 查看 PR below 查看任务 and 查看仓库, and renders PullRequestWorkbench', () => {
  const { render, form } = harness()
  form.snapshot = {
    status: 'ready',
    writable: true,
    value: {
      accounts: [
        { id: 'acc-gh', platform: 'github', username: 'octocat' },
      ],
      selectedAccountId: 'acc-gh',
    },
  }

  const prItem = {
    id: 'octocat/demo-app#12',
    number: 12,
    serialNumber: '#12',
    organizationId: 'octocat',
    repositoryId: 'octocat/demo-app',
    repositoryName: 'octocat/demo-app',
    title: 'Support PR viewer',
    description: '## Summary\nAdd PR list and details',
    formatType: 'MARKDOWN',
    state: 'open',
    rawState: 'open',
    draft: true,
    sourceBranch: 'feat/prs',
    targetBranch: 'main',
    author: { id: '1', name: 'octocat' },
    reviewers: [{ id: '2', name: 'reviewer1' }],
    assignees: [{ id: '1', name: 'octocat' }],
    labels: [{ id: '5', name: 'enhancement' }],
    hasConflict: true,
    commentsCount: 4,
    commitsCount: 3,
    additions: 120,
    deletions: 15,
    changedFiles: 6,
    webUrl: 'https://github.com/octocat/demo-app/pull/12',
    gmtCreate: '2026-11-20T00:00:00.000Z',
    gmtModified: '2026-11-23T12:00:00.000Z',
    mergedAt: null,
  }
  const prData = {
    user: { id: '1', username: 'octocat' },
    organizations: [{ id: 'octocat', name: 'octocat' }],
    repositories: [{ id: 'octocat/demo-app', name: 'octocat/demo-app' }],
    selectedOrganizationId: 'all',
    selectedRepositoryId: 'all',
    state: 'all',
    items: [prItem],
    totalCount: 1,
    page: 1,
    hasMore: false,
    nextPage: null,
    truncated: false,
  }

  const viewModeChanges = []
  const rendered = render({
    GitWorkbenchPage: [
      [{ kind: 'closed', accountId: '', returnToList: false }, () => {}],
      ['', () => {}],
      ['github', () => {}],
      ['', () => {}],
      ['', () => {}],
      [false, () => {}],
      [false, () => {}],
      ['', () => {}],
      ['prs', next => viewModeChanges.push(next)],
    ],
    PullRequestWorkbench: [
      ['', () => {}],
      ['all', () => {}],
      ['all', () => {}],
      ['', () => {}],
      ['', () => {}],
      [0, () => {}],
      ['octocat/demo-app#12', () => {}],
      [{ status: 'ready', data: prData, error: '', loadingMore: false, loadMoreError: '' }, () => {}],
      [{ status: 'idle', pr: null, baseDir: '', results: [], error: '' }, () => {}],
    ],
    PullRequestDetailPane: [
      [{ status: 'ready', detail: prItem, error: '' }, () => {}],
    ],
  })

  const viewModeSelectIdx = rendered.nodes.findIndex(node => String(node.props.className).includes('__viewModeSelect'))
  assert.ok(viewModeSelectIdx >= 0)
  assert.equal(rendered.nodes[viewModeSelectIdx].props.value, 'prs')

  // Verify option order: 查看任务 -> 查看仓库 -> 查看 PR
  const optionNodes = rendered.nodes.filter(node => node.tag === 'option')
  const viewOptionValues = optionNodes
    .map(node => node.props.value)
    .filter(value => value === 'tasks' || value === 'repos' || value === 'prs')
  assert.deepEqual(viewOptionValues, ['tasks', 'repos', 'prs'])
  assert.ok(rendered.text.includes('查看任务'))
  assert.ok(rendered.text.includes('查看仓库'))
  assert.ok(rendered.text.includes('查看 PR'))

  rendered.nodes[viewModeSelectIdx].props.onChange({ target: { value: 'prs' } })
  assert.deepEqual(viewModeChanges, ['prs'])

  for (const expected of [
    'Support PR viewer', '#12', '开放中', '草稿', '存在冲突',
    'feat/prs', 'main', 'demo-app', 'reviewer1',
    '+120 / -15 · 6 个文件', '共 1 个 PR', '在 GitHub 中打开',
    'Summary', 'Add PR list and details',
  ]) {
    assert.ok(rendered.text.includes(expected), `missing rendered PR text: ${expected}`)
  }

  const link = rendered.nodes.find(node => node.tag === 'a')
  assert.equal(link?.props.href, 'https://github.com/octocat/demo-app/pull/12')
  const handleBtns = rendered.nodes.filter(node => node.tag === 'button' && node.props['data-action'] === 'handle')
  assert.equal(handleBtns.length, 1)
  assert.ok(rendered.text.includes('处理'))
})

test('clicking Start on an open PR clones its repository, opens workspace, and launches a PR handling session', async () => {
  const rpcCalls = []
  const createdWorkspaces = []
  const openedWorkspaces = []
  const createdSessions = []
  const sentPrompts = []
  const openPr = {
    id: 'octocat/demo-app#12',
    number: 12,
    serialNumber: '#12',
    organizationId: 'octocat',
    repositoryId: 'octocat/demo-app',
    repositoryName: 'octocat/demo-app',
    title: 'Support PR viewer',
    description: 'Initial PR body',
    formatType: 'MARKDOWN',
    state: 'open',
    rawState: 'open',
    draft: false,
    sourceBranch: 'feat/prs',
    targetBranch: 'main',
    author: { id: '1', name: 'octocat' },
    reviewers: [{ id: '2', name: 'reviewer1' }],
    assignees: [],
    labels: [],
    hasConflict: false,
    webUrl: 'https://github.com/octocat/demo-app/pull/12',
    gmtCreate: '2026-11-20T00:00:00.000Z',
    gmtModified: '2026-11-23T12:00:00.000Z',
    mergedAt: null,
  }
  const mergedPr = {
    ...openPr,
    id: 'octocat/demo-app#9',
    number: 9,
    serialNumber: '#9',
    title: 'Already merged PR',
    state: 'merged',
    rawState: 'merged',
  }

  let definition
  const context = {
    window: {
      __ModuleLoader__: { load(value) { definition = value } },
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {},
    },
    console, AbortController, Intl, Date, URL, setTimeout, clearTimeout,
  }
  vm.runInNewContext(source, context)

  const stateSlots = []
  const refSlots = []
  const effectSlots = []
  let stateIdx = 0
  let refIdx = 0
  let effectIdx = 0
  let pendingEffects = []
  let latestTree = null

  let scheduled = false
  function scheduleRerender() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      rerender()
    })
  }

  const React = {
    createElement(type, props, ...children) { return { type, props: props || {}, children } },
    useState(initial) {
      const idx = stateIdx++
      if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
      const setState = (updater) => {
        stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
        scheduleRerender()
      }
      return [stateSlots[idx], setState]
    },
    useRef(initial) {
      const idx = refIdx++
      if (!(idx in refSlots)) refSlots[idx] = { current: initial }
      return refSlots[idx]
    },
    useCallback(fn) { return fn },
    useEffect(effect, deps) {
      const idx = effectIdx++
      const prev = effectSlots[idx]
      const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
      if (changed) pendingEffects.push({ idx, effect, deps })
    },
    useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
    useId() { return 'test-id' },
  }

  const plugin = definition.factory((name) => {
    if (name === 'react') return React
    if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
    throw new Error(`Unexpected require: ${name}`)
  })

  const registrations = []
  const rpc = {
    async call(_channel, endpoint, payload) {
      rpcCalls.push({ endpoint, payload })
      if (endpoint === 'listPrs') {
        return {
          ok: true,
          value: {
            user: { id: '1', username: 'octocat' },
            organizations: [{ id: 'octocat', name: 'octocat' }],
            repositories: [{ id: 'octocat/demo-app', name: 'octocat/demo-app' }],
            selectedOrganizationId: 'all',
            selectedRepositoryId: 'all',
            state: 'all',
            items: [openPr, mergedPr],
            totalCount: 2,
            page: 1,
            hasMore: false,
            nextPage: null,
            truncated: false,
          },
        }
      }
      if (endpoint === 'prDetail') {
        return {
          ok: true,
          value: { ...openPr, description: 'Detailed PR markdown body' },
        }
      }
      if (endpoint === 'cloneRepo') {
        return {
          ok: true,
          value: {
            empty: false,
            baseDir: '/Users/tester/project',
            results: [{
              name: 'demo-app',
              path: 'demo-app',
              targetDir: '/Users/tester/project/demo-app',
              status: 'cloned',
              error: '',
            }],
          },
        }
      }
      throw new Error(`Unexpected RPC: ${endpoint}`)
    },
  }
  const workspaces = {
    async create(input) {
      createdWorkspaces.push(input)
      return { workspaceId: `ws-${createdWorkspaces.length}`, path: input.path }
    },
  }
  const uiWorkspace = {
    async openWorkspace(id) {
      openedWorkspaces.push(id)
    },
  }
  const sessionRemote = {
    async create(input) {
      createdSessions.push(input)
      return { ok: true, value: { sessionId: `sess-${createdSessions.length}` } }
    },
    async prompt(input) {
      sentPrompts.push(input)
      return { ok: true, value: {} }
    },
  }
  const ghSnapshot = {
    status: 'ready',
    writable: true,
    value: {
      accounts: [{ id: 'acc-gh', platform: 'github', username: 'octocat' }],
      selectedAccountId: 'acc-gh',
      autoPrompt: { confirmBeforeSend: false },
    },
  }

  plugin.apply({
    effect(setup) { return setup() },
    locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
    configForms: { get: () => ({ getSnapshot: () => ghSnapshot, subscribe: () => () => {} }) },
    remote: { credentials: {}, session: sessionRemote },
    connection: { rpc },
    workspaces,
    uiWorkspace,
    layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
    slots: {
      inject(_owner, setup) { return setup() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  })

  const main = registrations.find(item => item.options.name === 'main')
  let pageSlotIdx = 0
  const savedUseState = React.useState
  React.useState = (initial) => {
    const idx = pageSlotIdx++
    if (idx === 8) return ['prs', () => {}]
    return [typeof initial === 'function' ? initial() : initial, () => {}]
  }
  function findPrWorkbench(node) {
    if (!node || typeof node !== 'object') return null
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = findPrWorkbench(child)
        if (found) return found
      }
      return null
    }
    if (typeof node.type === 'function' && node.type.name === 'PullRequestWorkbench') return node
    if (typeof node.type === 'function') return findPrWorkbench(node.type({ ...node.props, children: node.children }))
    return findPrWorkbench(node.children)
  }
  const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
  const workbenchNode = findPrWorkbench(mainTree)
  assert.ok(workbenchNode)
  React.useState = savedUseState

  const PullRequestWorkbench = workbenchNode.type
  const workbenchProps = workbenchNode.props

  function collectStartButtons(node, list = []) {
    if (!node || typeof node !== 'object') return list
    if (Array.isArray(node)) { node.forEach(child => collectStartButtons(child, list)); return list }
    if (typeof node.type === 'function') {
      if (node.type.name === 'PullRequestListItem') {
        collectStartButtons(node.type({ ...node.props, children: node.children }), list)
      }
      return list
    }
    if (node.type === 'button' && String(node.props?.className).includes('__taskActionBtn')) {
      list.push(node)
    }
    if (Array.isArray(node.children)) node.children.forEach(child => collectStartButtons(child, list))
    return list
  }

  function rerender() {
    stateIdx = 0
    refIdx = 0
    effectIdx = 0
    pendingEffects = []
    latestTree = PullRequestWorkbench(workbenchProps)
    const effectsToRun = pendingEffects
    pendingEffects = []
    for (const item of effectsToRun) {
      effectSlots[item.idx]?.cleanup?.()
      effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
      const cleanup = item.effect()
      effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
    }
  }

  rerender()
  await new Promise(resolve => setTimeout(resolve, 25))

  // Only the open PR gets a Handle button; merged PR does not
  const buttons = collectStartButtons(latestTree)
  assert.equal(buttons.length, 1)
  assert.equal(buttons[0].props['data-action'], 'handle')

  buttons[0].props.onClick({ stopPropagation() {} })
  await new Promise(resolve => setTimeout(resolve, 25))

  assert.deepEqual(JSON.parse(JSON.stringify(createdWorkspaces)), [
    { path: '/Users/tester/project/demo-app' },
  ])
  assert.deepEqual(openedWorkspaces, ['ws-1'])
  assert.deepEqual(JSON.parse(JSON.stringify(createdSessions)), [{ workspaceId: 'ws-1' }])
  assert.equal(sentPrompts.length, 1)
  assert.equal(sentPrompts[0].sessionId, 'sess-1')
  assert.ok(sentPrompts[0].content[0].text.includes('feat/prs -> main'))
  assert.ok(sentPrompts[0].content[0].text.includes('Detailed PR markdown body'))
  assert.ok(sentPrompts[0].content[0].text.includes('https://github.com/octocat/demo-app/pull/12'))
  assert.ok(sentPrompts[0].content[0].text.includes('/code-review'))
  assert.ok(sentPrompts[0].content[0].text.includes('/prototype'))
  assert.ok(sentPrompts[0].content[0].text.includes('/retro'))
  assert.equal(stateSlots[8].status, 'idle')

  const cloneCall = rpcCalls.find(call => call.endpoint === 'cloneRepo')
  assert.deepEqual(JSON.parse(JSON.stringify(cloneCall.payload)), {
    accountId: 'acc-gh',
    organizationId: 'octocat',
    repositoryId: 'octocat/demo-app',
    branch: 'feat/prs',
  })
})

test('FilterableSelect option buttons disable flex shrinking inside scrollable flex column', () => {
  const optionRuleMatch = source.match(/\.\$\{CN\}__selectOption\{([^}]*)\}/)
  assert.ok(optionRuleMatch, 'expected selectOption CSS rule')
  const declarations = optionRuleMatch[1]
  assert.match(declarations, /(?:^|;)flex:none(?:;|$)|(?:^|;)flex-shrink:0(?:;|$)/)
})

test('confirm-prompt dialog uses enlarged modal layout with tall editable textarea', () => {
  // Both clone modals must tag confirm state with the wide class so the dialog
  // receives the enlarged layout rules below.
  const confirmClassCount = (source.match(/isConfirmPrompt \? `\$\{CN\}__cloneModalConfirm` : ''/g) || []).length
  assert.equal(confirmClassCount, 2, 'task and PR clone modals must both apply the confirm sizing class')

  const widthRuleMatch = source.match(/\.\$\{CN\}__cloneModalConfirm\{([^}]*)\}/)
  assert.ok(widthRuleMatch, 'expected cloneModalConfirm width rule')
  assert.match(widthRuleMatch[1], /width:min\(\d{3,}px,100%\)/)

  const textareaRuleMatch = source.match(/\.\$\{CN\}__cloneModalConfirm \.\$\{CN\}__promptTextarea\{([^}]*)\}/)
  assert.ok(textareaRuleMatch, 'expected confirm textarea sizing rule')
  assert.match(textareaRuleMatch[1], /flex:1/)
  assert.match(textareaRuleMatch[1], /min-height:(?:3[2-9]|[4-9]\d)\d0?px/)

  // The editable preview textarea renders more rows than the compact settings
  // editor. Both modals share one confirm-prompt section, so the row count
  // appears once and each modal must reference the shared renderer.
  const previewRows = (source.match(/rows: 16,/g) || []).length
  assert.ok(previewRows >= 1, 'confirm previews must use the enlarged row count')
  const sharedSectionCount = (source.match(/isConfirmPrompt && renderConfirmPromptSection\(\{/g) || []).length
  assert.equal(sharedSectionCount, 2, 'task and PR clone modals must both render the shared confirm-prompt section')
})

test('renders empty placeholder for Yunxiao empty rich-text JSON and converts rich-text HTML cleanly', () => {
  const { render, form } = harness()
  form.snapshot = accountSnapshot()

  const emptyRichIssue = makeIssue({
    id: 'issue-empty-rich',
    formatType: 'RICHTEXT',
    description: '{"htmlValue":" <article class=\\"4ever-article\\"> <p style=\\"text-align:left;text-indent:0;margin-left:0\\"> <span> </span> </p> </article>","jsonMLValue":["root",{},["p",{},["span",{"data-type":"text"},["span",{"data-type":"leaf"},""]]]]}',
  })
  const emptyRender = render(pageStates(issueData({ items: [emptyRichIssue], truncated: false }), {
    selectedIssueId: emptyRichIssue.id,
    detailItem: emptyRichIssue,
  }))
  assert.ok(emptyRender.text.includes('暂无描述。'))
  assert.equal(emptyRender.text.includes('htmlValue'), false)
  assert.equal(emptyRender.text.includes('4ever-article'), false)

  const richIssue = makeIssue({
    id: 'issue-rich-content',
    formatType: 'RICHTEXT',
    description: JSON.stringify({
      htmlValue: '<article class="4ever-article"><h2>排查步骤</h2><p>修复<strong>商贸拓客</strong>报错 <code>500</code></p><ul><li><p><span>检查入参</span></p></li></ul></article>',
      jsonMLValue: ['root', {}],
    }),
  })
  const richRender = render(pageStates(issueData({ items: [richIssue], truncated: false }), {
    selectedIssueId: richIssue.id,
    detailItem: richIssue,
  }))
  assert.ok(richRender.text.includes('排查步骤'))
  assert.ok(richRender.text.includes('商贸拓客'))
  assert.ok(richRender.text.includes('500'))
  assert.ok(richRender.text.includes('检查入参'))
  assert.equal(richRender.text.includes('htmlValue'), false)
  assert.equal(richRender.text.includes('4ever-article'), false)
  assert.ok(richRender.nodes.some(node => node.tag === 'h2'))
  assert.ok(richRender.nodes.some(node => node.tag === 'strong'))
  assert.ok(richRender.nodes.some(node => node.tag === 'code'))
  assert.ok(richRender.nodes.some(node => node.tag === 'ul'))
  assert.equal(richRender.nodes.some(node => Object.hasOwn(node.props, 'dangerouslySetInnerHTML')), false)
})

test('prompt settings modal lets users edit and save custom templates and toggles', async () => {
  const savedCalls = []
  const { render, form } = harness()
  form.snapshot = {
    status: 'ready',
    writable: true,
    value: {
      accounts: [{ id: 'acc-1', platform: 'codeup', username: 'tester' }],
      selectedAccountId: 'acc-1',
      autoPrompt: {
        enabled: true,
        confirmBeforeSend: true,
        taskStart: '自定义开始：{{serial}} {{title}}',
        taskContinue: '自定义继续：{{title}}',
        prHandle: '自定义处理 PR：{{branches}}',
      },
    },
  }
  form.set = async (key, value) => {
    savedCalls.push({ key, value })
    return true
  }

  const data = issueData()
  const modalChanges = []
  const closedRender = render(pageStates(data, { setModal: next => modalChanges.push(next) }))
  const openBtn = closedRender.nodes.find(node => node.tag === 'button' && node.props['data-action'] === 'open-prompt-settings')
  assert.ok(openBtn)
  openBtn.props.onClick()
  assert.deepEqual(JSON.parse(JSON.stringify(modalChanges)), [{ kind: 'prompts', accountId: '', returnToList: false }])

  const openRender = render(pageStates(data, {
    modal: { kind: 'prompts', accountId: '', returnToList: false },
  }))
  assert.ok(openRender.text.includes('自动发送消息设置'))
  assert.ok(openRender.text.includes('任务 · 开始'))
  assert.ok(openRender.text.includes('任务 · 继续'))
  assert.ok(openRender.text.includes('PR · 处理'))
  const textarea = openRender.nodes.find(node => node.tag === 'textarea')
  assert.equal(textarea?.props.value, '自定义开始：{{serial}} {{title}}')

  const saveBtn = openRender.nodes.find(node => node.tag === 'button' && node.props['data-action'] === 'save-prompt-settings')
  assert.ok(saveBtn)
  saveBtn.props.onClick()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(savedCalls.length, 1)
  assert.equal(savedCalls[0].key, 'autoPrompt')
  assert.deepEqual(JSON.parse(JSON.stringify(savedCalls[0].value)), {
    enabled: true,
    confirmBeforeSend: true,
    taskStart: '自定义开始：{{serial}} {{title}}',
    taskContinue: '自定义继续：{{title}}',
    prHandle: '自定义处理 PR：{{branches}}',
  })
})

test('supports custom start/continue templates, disabled auto-send, and confirm-before-send preview editing', async () => {
  const startIssue = makeIssue({ id: 'issue-s', title: '新任务A', serialNumber: 'T-1', statusStageId: '1' })
  const continueIssue = makeIssue({ id: 'issue-c', title: '进行中B', serialNumber: 'T-2', statusStageId: '2' })

  async function runTaskAction({ autoPrompt, actionIndex, confirmAction = 'send', editedText = '' }) {
    let definition
    const context = {
      window: {
        __ModuleLoader__: { load(value) { definition = value } },
        innerHeight: 800,
        addEventListener() {},
        removeEventListener() {},
      },
      console, AbortController, Intl, Date, URL,
    }
    vm.runInNewContext(source, context)

    const stateSlots = []
    const refSlots = []
    const effectSlots = []
    let stateIdx = 0
    let refIdx = 0
    let effectIdx = 0
    let pendingEffects = []
    let latestTree = null
    let scheduled = false
    function scheduleRerender() {
      if (scheduled) return
      scheduled = true
      queueMicrotask(() => { scheduled = false; rerender() })
    }
    const React = {
      createElement(type, props, ...children) { return { type, props: props || {}, children } },
      useState(initial) {
        const idx = stateIdx++
        if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
        const setState = (updater) => {
          stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
          scheduleRerender()
        }
        return [stateSlots[idx], setState]
      },
      useRef(initial) {
        const idx = refIdx++
        if (!(idx in refSlots)) refSlots[idx] = { current: initial }
        return refSlots[idx]
      },
      useCallback(fn) { return fn },
      useEffect(effect, deps) {
        const idx = effectIdx++
        const prev = effectSlots[idx]
        const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
        if (changed) pendingEffects.push({ idx, effect, deps })
      },
      useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
      useId() { return 'test-id' },
    }
    const plugin = definition.factory((name) => {
      if (name === 'react') return React
      if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
      throw new Error(`Unexpected require: ${name}`)
    })
    const registrations = []
    const openedWorkspaces = []
    const focusedSessions = []
    const sessionCalls = { create: [], prompt: [] }
    const rpc = {
      async call(_channel, endpoint, payload) {
        if (endpoint === 'load') {
          return { ok: true, value: issueData({ items: [startIssue, continueIssue], totalCount: 2, hasMore: false, truncated: false }) }
        }
        if (endpoint === 'detail') {
          const base = payload.issueId === 'issue-s' ? startIssue : continueIssue
          return { ok: true, value: { ...base, description: `详情-${base.serialNumber}` } }
        }
        if (endpoint === 'cloneRepos') {
          return {
            ok: true,
            value: {
              empty: false,
              baseDir: '/Users/tester/project',
              results: [{ name: 'repo-a', path: 'repo-a', targetDir: '/Users/tester/project/repo-a', status: 'exists', error: '' }],
            },
          }
        }
        throw new Error(`Unexpected RPC: ${endpoint}`)
      },
    }
    const workspaces = { async create(input) { return { workspaceId: 'ws-9', path: input.path } } }
    const uiWorkspace = {
      async openWorkspace(id) { openedWorkspaces.push(id) },
      async openSession(id) { focusedSessions.push(id) },
    }
    const sessionRemote = {
      async create(req) { sessionCalls.create.push(req); return { ok: true, value: { sessionId: 'sess-9' } } },
      async prompt(req) { sessionCalls.prompt.push(req); return { ok: true, value: { accepted: true } } },
    }
    const snap = {
      status: 'ready',
      writable: true,
      value: {
        accounts: [{ id: 'acc-1', platform: 'codeup', username: 'tester' }],
        selectedAccountId: 'acc-1',
        autoPrompt,
      },
    }
    plugin.apply({
      effect(setup) { return setup() },
      locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
      configForms: { get: () => ({ getSnapshot: () => snap, subscribe: () => () => {} }) },
      remote: { credentials: {}, session: sessionRemote },
      connection: { rpc },
      workspaces,
      uiWorkspace,
      layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
      slots: {
        inject(_owner, setup) { return setup() },
        register(options, component) { registrations.push({ options, component }); return () => {} },
      },
    })

    const main = registrations.find(item => item.options.name === 'main')
    function findNode(node, name) {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) { for (const c of node) { const f = findNode(c, name); if (f) return f }; return null }
      if (typeof node.type === 'function' && node.type.name === name) return node
      if (typeof node.type === 'function') return findNode(node.type({ ...node.props, children: node.children }), name)
      return findNode(node.children, name)
    }
    const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
    const workbenchNode = findNode(mainTree, 'IssueWorkbench')
    const IssueWorkbench = workbenchNode.type
    const workbenchProps = workbenchNode.props

    function collect(node, pred, list = []) {
      if (!node || typeof node !== 'object') return list
      if (Array.isArray(node)) { node.forEach(c => collect(c, pred, list)); return list }
      if (typeof node.type === 'function') {
        if (node.type.name === 'IssueListItem' || node.type.name === 'TaskCloneModal' || node.type.name === 'DialogModal') {
          collect(node.type({ ...node.props, children: node.children }), pred, list)
        }
        return list
      }
      if (pred(node)) list.push(node)
      if (node.props?.footer) collect(node.props.footer, pred, list)
      if (Array.isArray(node.children)) node.children.forEach(c => collect(c, pred, list))
      return list
    }

    function rerender() {
      stateIdx = 0; refIdx = 0; effectIdx = 0; pendingEffects = []
      latestTree = IssueWorkbench(workbenchProps)
      const effectsToRun = pendingEffects
      pendingEffects = []
      for (const item of effectsToRun) {
        effectSlots[item.idx]?.cleanup?.()
        effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
        const cleanup = item.effect()
        effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
    }

    rerender()
    await new Promise(resolve => setTimeout(resolve, 25))
    const actionBtns = collect(latestTree, n => n.type === 'button' && String(n.props?.className).includes('__taskActionBtn'))
    actionBtns[actionIndex].props.onClick({ stopPropagation() {} })
    await new Promise(resolve => setTimeout(resolve, 25))

    const previewStatus = stateSlots[6].status
    const previewDraft = stateSlots[6].promptDraft || ''
    if (previewStatus === 'confirm-prompt') {
      if (editedText) {
        const ta = collect(latestTree, n => n.type === 'textarea')[0]
        assert.ok(ta)
        ta.props.onChange({ target: { value: editedText } })
        await new Promise(resolve => setTimeout(resolve, 10))
      }
      const targetAction = confirmAction === 'skip' ? 'skip-send-prompt' : 'confirm-send-prompt'
      const btn = collect(latestTree, n => n.type === 'button' && n.props?.['data-action'] === targetAction)[0]
      assert.ok(btn, `expected modal button ${targetAction}`)
      btn.props.onClick()
      await new Promise(resolve => setTimeout(resolve, 25))
    }

    return { previewStatus, previewDraft, openedWorkspaces, focusedSessions, sessionCalls, finalStatus: stateSlots[6].status }
  }

  // 1. Custom taskStart template
  const startRes = await runTaskAction({
    autoPrompt: { enabled: true, confirmBeforeSend: false, taskStart: 'START {{serial}}: {{title}} | {{description}}', taskContinue: 'CONT {{serial}}' },
    actionIndex: 0,
  })
  assert.equal(startRes.openedWorkspaces[0], 'ws-9')
  assert.equal(startRes.focusedSessions[0], 'sess-9')
  assert.equal(startRes.sessionCalls.prompt[0].content[0].text, 'START T-1: 新任务A | 详情-T-1')

  // 2. Custom taskContinue template creates a new session and sends continue template
  const contRes = await runTaskAction({
    autoPrompt: { enabled: true, confirmBeforeSend: false, taskStart: 'START {{serial}}', taskContinue: 'CONT {{serial}}: {{title}}' },
    actionIndex: 1,
  })
  assert.equal(contRes.sessionCalls.create.length, 1)
  assert.equal(contRes.sessionCalls.prompt[0].content[0].text, 'CONT T-2: 进行中B')

  // 3. Disabled auto-send opens workspace without creating a session
  const disabledRes = await runTaskAction({
    autoPrompt: { enabled: false, confirmBeforeSend: false, taskStart: 'SHOULD NOT SEND' },
    actionIndex: 0,
  })
  assert.equal(disabledRes.openedWorkspaces[0], 'ws-9')
  assert.equal(disabledRes.sessionCalls.create.length, 0)
  assert.equal(disabledRes.sessionCalls.prompt.length, 0)

  // 4. Confirm-before-send lets user edit before sending
  const confirmSendRes = await runTaskAction({
    autoPrompt: { enabled: true, confirmBeforeSend: true, taskStart: 'DRAFT {{serial}}' },
    actionIndex: 0,
    confirmAction: 'send',
    editedText: 'EDITED BY USER: T-1',
  })
  assert.equal(confirmSendRes.previewStatus, 'confirm-prompt')
  assert.equal(confirmSendRes.previewDraft, 'DRAFT T-1')
  assert.equal(confirmSendRes.openedWorkspaces[0], 'ws-9')
  assert.equal(confirmSendRes.sessionCalls.prompt[0].content[0].text, 'EDITED BY USER: T-1')

  // 5. Confirm-before-send skip opens workspace without sending
  const confirmSkipRes = await runTaskAction({
    autoPrompt: { enabled: true, confirmBeforeSend: true, taskStart: 'DRAFT {{serial}}' },
    actionIndex: 0,
    confirmAction: 'skip',
  })
  assert.equal(confirmSkipRes.previewStatus, 'confirm-prompt')
  assert.equal(confirmSkipRes.openedWorkspaces[0], 'ws-9')
  assert.equal(confirmSkipRes.sessionCalls.create.length, 0)
  assert.equal(confirmSkipRes.sessionCalls.prompt.length, 0)

  // 6. Missing confirmBeforeSend key defaults to confirm-first (new default behavior)
  const defaultConfirmRes = await runTaskAction({
    autoPrompt: { enabled: true },
    actionIndex: 0,
  })
  assert.equal(defaultConfirmRes.previewStatus, 'confirm-prompt')
  assert.ok(defaultConfirmRes.previewDraft.includes('新任务A'))

  // 7. Entirely missing autoPrompt config also defaults to confirm-first
  const missingConfigRes = await runTaskAction({
    autoPrompt: undefined,
    actionIndex: 1,
  })
  assert.equal(missingConfigRes.previewStatus, 'confirm-prompt')
  assert.ok(missingConfigRes.previewDraft.includes('进行中B'))

  // 8. Explicit opt-out keeps the old send-immediately behavior
  const optOutRes = await runTaskAction({
    autoPrompt: { enabled: true, confirmBeforeSend: false },
    actionIndex: 1,
  })
  assert.equal(optOutRes.previewStatus, 'idle')
  assert.equal(optOutRes.sessionCalls.prompt.length, 1)
  assert.ok(optOutRes.sessionCalls.prompt[0].content[0].text.includes('进行中B'))
})

test('sends task continue prompt reliably when DSH connects workspace or unmounts panel on openWorkspace', async () => {
  const continueIssue = makeIssue({ id: 'issue-cont', title: '继续开发任务', serialNumber: 'T-42', statusStageId: '2' })

  async function runScenario({ withConnectWorkspace, promptError = null }) {
    let definition
    const context = {
      window: {
        __ModuleLoader__: { load(value) { definition = value } },
        innerHeight: 800,
        addEventListener() {},
        removeEventListener() {},
      },
      console, AbortController, Intl, Date, URL,
    }
    vm.runInNewContext(source, context)

    const stateSlots = []
    const refSlots = []
    const effectSlots = []
    let stateIdx = 0
    let refIdx = 0
    let effectIdx = 0
    let pendingEffects = []
    let latestTree = null
    let scheduled = false
    function scheduleRerender() {
      if (scheduled) return
      scheduled = true
      queueMicrotask(() => { scheduled = false; rerender() })
    }
    const React = {
      createElement(type, props, ...children) { return { type, props: props || {}, children } },
      useState(initial) {
        const idx = stateIdx++
        if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
        const setState = (updater) => {
          stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
          scheduleRerender()
        }
        return [stateSlots[idx], setState]
      },
      useRef(initial) {
        const idx = refIdx++
        if (!(idx in refSlots)) refSlots[idx] = { current: initial }
        return refSlots[idx]
      },
      useCallback(fn) { return fn },
      useEffect(effect, deps) {
        const idx = effectIdx++
        const prev = effectSlots[idx]
        const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
        if (changed) pendingEffects.push({ idx, effect, deps })
      },
      useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
      useId() { return 'test-id' },
    }
    const plugin = definition.factory((name) => {
      if (name === 'react') return React
      if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
      throw new Error(`Unexpected require: ${name}`)
    })

    const events = []
    const sessionCalls = { create: [], prompt: [] }
    const registrations = []

    function simulatePanelUnmount() {
      events.push('unmount')
      for (const slot of effectSlots) {
        slot?.cleanup?.()
      }
    }

    const rpc = {
      async call(_channel, endpoint) {
        if (endpoint === 'load') {
          return { ok: true, value: issueData({ items: [continueIssue], totalCount: 1, hasMore: false, truncated: false }) }
        }
        if (endpoint === 'detail') {
          return { ok: true, value: { ...continueIssue, description: '详细继续说明' } }
        }
        if (endpoint === 'cloneRepos') {
          return {
            ok: true,
            value: {
              empty: false,
              baseDir: '/Users/tester/project',
              results: [{ name: 'repo-c', path: 'repo-c', targetDir: '/Users/tester/project/repo-c', status: 'exists', error: '' }],
            },
          }
        }
        throw new Error(`Unexpected RPC: ${endpoint}`)
      },
    }
    const workspaces = { async create(input) { return { workspaceId: 'ws-cont', path: input.path } } }
    const uiWorkspace = withConnectWorkspace
      ? {
          async connectWorkspace(wsId) {
            events.push(`connectWorkspace:${wsId}`)
            return 'sess-connected'
          },
          async openWorkspace(wsId) {
            events.push(`openWorkspace:${wsId}`)
            simulatePanelUnmount()
          },
          openSession(sid) {
            events.push(`openSession:${sid}`)
            simulatePanelUnmount()
          },
        }
      : {
          async openWorkspace(wsId, beforeOpen) {
            events.push(`openWorkspace:${wsId}`)
            beforeOpen?.('sess-before-open')
            // Mirrors real DSH AppFrame unmounting the panel on selectPanel(null)
            simulatePanelUnmount()
          },
        }
    const sessionRemote = {
      async create(req) {
        events.push(`session.create:${req.workspaceId}`)
        sessionCalls.create.push(req)
        return { ok: true, value: { sessionId: 'sess-extra' } }
      },
      async prompt(req) {
        events.push(`session.prompt:${req.sessionId}`)
        sessionCalls.prompt.push(req)
        if (promptError) return { ok: false, error: { code: 'session/failed', message: promptError } }
        return { ok: true, value: { accepted: true } }
      },
    }

    const handoffSnapshot = {
      status: 'ready',
      writable: true,
      value: {
        accounts: [{ id: 'acc-1', platform: 'codeup', username: 'tester' }],
        selectedAccountId: 'acc-1',
        autoPrompt: { confirmBeforeSend: false },
      },
    }
    plugin.apply({
      effect(setup) { return setup() },
      locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
      configForms: { get: () => ({ getSnapshot: () => handoffSnapshot, subscribe: () => () => {} }) },
      remote: { credentials: {}, session: sessionRemote },
      connection: { rpc },
      workspaces,
      uiWorkspace,
      layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
      slots: {
        inject(_owner, setup) { return setup() },
        register(options, component) { registrations.push({ options, component }); return () => {} },
      },
    })

    const main = registrations.find(item => item.options.name === 'main')
    function findNode(node, name) {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) { for (const c of node) { const f = findNode(c, name); if (f) return f }; return null }
      if (typeof node.type === 'function' && node.type.name === name) return node
      if (typeof node.type === 'function') return findNode(node.type({ ...node.props, children: node.children }), name)
      return findNode(node.children, name)
    }
    const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
    const workbenchNode = findNode(mainTree, 'IssueWorkbench')
    const IssueWorkbench = workbenchNode.type
    const workbenchProps = workbenchNode.props

    function collect(node, pred, list = []) {
      if (!node || typeof node !== 'object') return list
      if (Array.isArray(node)) { node.forEach(c => collect(c, pred, list)); return list }
      if (typeof node.type === 'function') {
        if (node.type.name === 'IssueListItem') {
          collect(node.type({ ...node.props, children: node.children }), pred, list)
        }
        return list
      }
      if (pred(node)) list.push(node)
      if (Array.isArray(node.children)) node.children.forEach(c => collect(c, pred, list))
      return list
    }

    function rerender() {
      stateIdx = 0; refIdx = 0; effectIdx = 0; pendingEffects = []
      latestTree = IssueWorkbench(workbenchProps)
      const effectsToRun = pendingEffects
      pendingEffects = []
      for (const item of effectsToRun) {
        effectSlots[item.idx]?.cleanup?.()
        effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
        const cleanup = item.effect()
        effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
    }

    rerender()
    await new Promise(resolve => setTimeout(resolve, 25))
    const continueBtn = collect(latestTree, n => n.type === 'button' && n.props?.['data-action'] === 'continue')[0]
    assert.ok(continueBtn)
    continueBtn.props.onClick({ stopPropagation() {} })
    await new Promise(resolve => setTimeout(resolve, 25))

    return { events, sessionCalls, cloneState: stateSlots[6] }
  }

  // 1. Real DSH path: connectWorkspace -> prompt -> openSession (no duplicate session.create)
  const dshRes = await runScenario({ withConnectWorkspace: true })
  assert.deepEqual(dshRes.events, [
    'connectWorkspace:ws-cont',
    'session.prompt:sess-connected',
    'openSession:sess-connected',
    'unmount',
  ])
  assert.equal(dshRes.sessionCalls.create.length, 0)
  assert.equal(dshRes.sessionCalls.prompt.length, 1)
  assert.equal(dshRes.sessionCalls.prompt[0].sessionId, 'sess-connected')
  assert.ok(dshRes.sessionCalls.prompt[0].content[0].text.includes('继续开发任务'))
  assert.ok(dshRes.sessionCalls.prompt[0].content[0].text.includes('详细继续说明'))

  // 2. Fallback openWorkspace path where openWorkspace unmounts the panel immediately
  const unmountRes = await runScenario({ withConnectWorkspace: false })
  assert.deepEqual(unmountRes.events, [
    'openWorkspace:ws-cont',
    'unmount',
    'session.prompt:sess-before-open',
  ])
  assert.equal(unmountRes.sessionCalls.create.length, 0)
  assert.equal(unmountRes.sessionCalls.prompt.length, 1)
  assert.equal(unmountRes.sessionCalls.prompt[0].sessionId, 'sess-before-open')

  // 3. Prompt failure stays visible in the modal without silently navigating to an empty dialog
  const failRes = await runScenario({ withConnectWorkspace: true, promptError: 'model unavailable' })
  assert.deepEqual(failRes.events, [
    'connectWorkspace:ws-cont',
    'session.prompt:sess-connected',
  ])
  assert.equal(failRes.cloneState.status, 'done')
  assert.ok(failRes.cloneState.error.includes('model unavailable'))
})

test('confirm-prompt preview can pick a session model applied before the prompt sends', async () => {
  const startIssue = makeIssue({ id: 'issue-m', title: '模型任务A', serialNumber: 'T-M1', statusStageId: '1' })

  const catalogPayload = {
    default: { provider: 'deepseek', model: 'deepseek-chat' },
    routableProviders: ['deepseek', 'moonshot'],
    groups: [
      {
        id: 'deepseek', name: 'DeepSeek',
        models: [
          { id: 'deepseek-chat', name: 'DeepSeek Chat' },
          {
            id: 'deepseek-reasoner', name: 'DeepSeek Reasoner',
            reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low' },
          },
        ],
      },
      { id: 'moonshot', name: 'Moonshot', models: [{ id: 'kimi-k2', name: 'Kimi K2' }] },
    ],
    failures: [],
  }

  async function runScenario({
    withModelApi = true,
    selectModelError = '',
    confirmAction = 'send',
    pickModelValue = '',
    pickEffort = '',
    openSessionId = '',
  }) {
    let definition
    const context = {
      window: {
        __ModuleLoader__: { load(value) { definition = value } },
        innerHeight: 800,
        addEventListener() {},
        removeEventListener() {},
      },
      console, AbortController, Intl, Date, URL,
    }
    vm.runInNewContext(source, context)

    const stateSlots = []
    const refSlots = []
    const effectSlots = []
    let stateIdx = 0
    let refIdx = 0
    let effectIdx = 0
    let pendingEffects = []
    let latestTree = null
    let scheduled = false
    function scheduleRerender() {
      if (scheduled) return
      scheduled = true
      queueMicrotask(() => { scheduled = false; rerender() })
    }
    const React = {
      createElement(type, props, ...children) { return { type, props: props || {}, children } },
      useState(initial) {
        const idx = stateIdx++
        if (!(idx in stateSlots)) stateSlots[idx] = typeof initial === 'function' ? initial() : initial
        const setState = (updater) => {
          stateSlots[idx] = typeof updater === 'function' ? updater(stateSlots[idx]) : updater
          scheduleRerender()
        }
        return [stateSlots[idx], setState]
      },
      useRef(initial) {
        const idx = refIdx++
        if (!(idx in refSlots)) refSlots[idx] = { current: initial }
        return refSlots[idx]
      },
      useCallback(fn) { return fn },
      useEffect(effect, deps) {
        const idx = effectIdx++
        const prev = effectSlots[idx]
        const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))
        if (changed) pendingEffects.push({ idx, effect, deps })
      },
      useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
      useId() { return 'test-id' },
    }
    const plugin = definition.factory((name) => {
      if (name === 'react') return React
      if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
      throw new Error(`Unexpected require: ${name}`)
    })
    const registrations = []
    const openedWorkspaces = []
    const focusedSessions = []
    const sessionEvents = []
    const rpc = {
      async call(_channel, endpoint, payload) {
        if (endpoint === 'load') {
          return { ok: true, value: issueData({ items: [startIssue], totalCount: 1, hasMore: false, truncated: false }) }
        }
        if (endpoint === 'detail') {
          return { ok: true, value: { ...startIssue, description: '详情-T-M1' } }
        }
        if (endpoint === 'cloneRepos') {
          return {
            ok: true,
            value: {
              empty: false,
              baseDir: '/Users/tester/project',
              results: [{ name: 'repo-a', path: 'repo-a', targetDir: '/Users/tester/project/repo-a', status: 'exists', error: '' }],
            },
          }
        }
        throw new Error(`Unexpected RPC: ${endpoint}`)
      },
    }
    const workspaces = { async create(input) { return { workspaceId: 'ws-9', path: input.path } } }
    const uiWorkspace = {
      async openWorkspace(id, cb) {
        openedWorkspaces.push(id)
        if (openSessionId && typeof cb === 'function') cb(openSessionId)
      },
      async openSession(id) { focusedSessions.push(id) },
    }
    const sessionRemote = {
      async create(req) { sessionEvents.push(['create', req]); return { ok: true, value: { sessionId: 'sess-9' } } },
      async prompt(req) { sessionEvents.push(['prompt', req]); return { ok: true, value: { accepted: true } } },
    }
    if (withModelApi) {
      sessionRemote.modelCatalog = async () => {
        sessionEvents.push(['modelCatalog'])
        return { ok: true, value: catalogPayload }
      }
      sessionRemote.selectModel = async (req) => {
        sessionEvents.push(['selectModel', req])
        if (selectModelError) return { ok: false, error: { message: selectModelError } }
        return { ok: true, value: { selected: { provider: req.provider, model: req.model } } }
      }
    }
    const snap = {
      status: 'ready',
      writable: true,
      value: {
        accounts: [{ id: 'acc-1', platform: 'codeup', username: 'tester' }],
        selectedAccountId: 'acc-1',
        autoPrompt: { enabled: true, confirmBeforeSend: true, taskStart: 'DRAFT {{serial}}' },
      },
    }
    plugin.apply({
      effect(setup) { return setup() },
      locale: { register() { return () => {} }, bind() { return key => zhDict[key] ?? key } },
      configForms: { get: () => ({ getSnapshot: () => snap, subscribe: () => () => {} }) },
      remote: { credentials: {}, session: sessionRemote },
      connection: { rpc },
      workspaces,
      uiWorkspace,
      layout: { panelInfo: { getSnapshot: () => ({ activePanelId: null }) }, selectPanel() {} },
      slots: {
        inject(_owner, setup) { return setup() },
        register(options, component) { registrations.push({ options, component }); return () => {} },
      },
    })

    const main = registrations.find(item => item.options.name === 'main')
    function findNode(node, name) {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) { for (const c of node) { const f = findNode(c, name); if (f) return f } return null }
      if (typeof node.type === 'function' && node.type.name === name) return node
      if (typeof node.type === 'function') return findNode(node.type({ ...node.props, children: node.children }), name)
      return findNode(node.children, name)
    }
    const mainTree = React.createElement(main.component, { ...main.options.inject(), t: key => zhDict[key] ?? key })
    const workbenchNode = findNode(mainTree, 'IssueWorkbench')
    const IssueWorkbench = workbenchNode.type
    const workbenchProps = workbenchNode.props

    const RENDERABLE = new Set(['IssueListItem', 'TaskCloneModal', 'DialogModal', 'NativeSelect'])
    function collect(node, pred, list = []) {
      if (!node || typeof node !== 'object') return list
      if (Array.isArray(node)) { node.forEach(c => collect(c, pred, list)); return list }
      if (typeof node.type === 'function') {
        if (RENDERABLE.has(node.type.name)) {
          collect(node.type({ ...node.props, children: node.children }), pred, list)
        }
        return list
      }
      if (pred(node)) list.push(node)
      if (node.props?.footer) collect(node.props.footer, pred, list)
      if (node.props?.anchor) collect(node.props.anchor, pred, list)
      if (Array.isArray(node.children)) node.children.forEach(c => collect(c, pred, list))
      return list
    }

    function rerender() {
      stateIdx = 0; refIdx = 0; effectIdx = 0; pendingEffects = []
      latestTree = IssueWorkbench(workbenchProps)
      const effectsToRun = pendingEffects
      pendingEffects = []
      for (const item of effectsToRun) {
        effectSlots[item.idx]?.cleanup?.()
        effectSlots[item.idx] = { deps: item.deps, cleanup: undefined }
        const cleanup = item.effect()
        effectSlots[item.idx].cleanup = typeof cleanup === 'function' ? cleanup : undefined
      }
    }

    rerender()
    await new Promise(resolve => setTimeout(resolve, 25))
    const actionBtns = collect(latestTree, n => n.type === 'button' && String(n.props?.className).includes('__taskActionBtn'))
    assert.ok(actionBtns.length >= 1, 'expected a start/continue button')
    actionBtns[0].props.onClick({ stopPropagation() {} })
    await new Promise(resolve => setTimeout(resolve, 30))

    const previewStatus = stateSlots[6].status
    const result = {
      previewStatus,
      sessionEvents,
      openedWorkspaces,
      focusedSessions,
      modelSelectFound: false,
      pickerRowFound: false,
      effortSelectFound: false,
      defaultOptionLabel: '',
      finalStatus: '',
      finalError: '',
    }
    if (previewStatus !== 'confirm-prompt') return result

    const pickerRows = collect(latestTree, n => n.props?.['data-role'] === 'model-picker')
    const modelSelects = collect(latestTree, n => n.type === 'select' && String(n.props?.className).includes('__modelSelect'))
    result.modelSelectFound = modelSelects.length > 0
    result.pickerRowFound = pickerRows.length > 0
    if (modelSelects.length > 0) {
      const options = []
      const visitOptions = (node) => {
        if (!node || typeof node !== 'object') return
        if (Array.isArray(node)) { node.forEach(visitOptions); return }
        if (node.type === 'option') options.push({ value: node.props?.value, label: node.children?.[0] })
        if (Array.isArray(node.children)) node.children.forEach(visitOptions)
      }
      visitOptions(modelSelects[0])
      result.options = options
      result.defaultOptionLabel = String(options[0]?.label ?? '')
    }

    if (pickModelValue && modelSelects.length > 0) {
      modelSelects[0].props.onChange({ target: { value: pickModelValue } })
      await new Promise(resolve => setTimeout(resolve, 15))
    }
    if (pickEffort) {
      const effortSelects = collect(latestTree, n => n.type === 'select' && String(n.props?.className).includes('__effortSelect'))
      result.effortSelectFound = effortSelects.length > 0
      if (effortSelects.length > 0) {
        effortSelects[0].props.onChange({ target: { value: pickEffort } })
        await new Promise(resolve => setTimeout(resolve, 15))
      }
    }

    const targetAction = confirmAction === 'skip' ? 'skip-send-prompt' : 'confirm-send-prompt'
    const btn = collect(latestTree, n => n.type === 'button' && n.props?.['data-action'] === targetAction)[0]
    assert.ok(btn, `expected modal button ${targetAction}`)
    btn.props.onClick()
    await new Promise(resolve => setTimeout(resolve, 30))
    result.finalStatus = stateSlots[6].status
    result.finalError = stateSlots[6].error || ''
    return result
  }

  // 1. Picking a model with a reasoning effort applies both before the prompt sends.
  const picked = await runScenario({
    pickModelValue: '["deepseek","deepseek-reasoner"]',
    pickEffort: 'high',
  })
  assert.equal(picked.previewStatus, 'confirm-prompt')
  assert.equal(picked.modelSelectFound, true)
  assert.ok(picked.defaultOptionLabel.includes('DeepSeek Chat'), `default option should name the host default model: ${picked.defaultOptionLabel}`)
  assert.equal(picked.effortSelectFound, true)
  const eventTypes = picked.sessionEvents.map(event => event[0])
  const selectIdx = eventTypes.indexOf('selectModel')
  const promptIdx = eventTypes.indexOf('prompt')
  assert.ok(selectIdx >= 0, 'selectModel must be called')
  assert.ok(promptIdx > selectIdx, 'selectModel must run before prompt')
  const selectReq = picked.sessionEvents[selectIdx][1]
  assert.deepEqual(JSON.parse(JSON.stringify(selectReq)), {
    sessionId: 'sess-9',
    provider: 'deepseek',
    model: 'deepseek-reasoner',
    reasoningEffort: 'high',
  })

  // 2. Leaving the picker on the default option never calls selectModel.
  const untouched = await runScenario({})
  assert.equal(untouched.modelSelectFound, true)
  assert.equal(untouched.sessionEvents.some(event => event[0] === 'selectModel'), false)
  assert.equal(untouched.sessionEvents.some(event => event[0] === 'prompt'), true)

  // 3. Models without reasoning efforts hide the effort select, and the
  // selection applies without a reasoningEffort key.
  const plain = await runScenario({ pickModelValue: '["moonshot","kimi-k2"]' })
  assert.equal(plain.effortSelectFound, false)
  const plainSelect = plain.sessionEvents.find(event => event[0] === 'selectModel')
  assert.ok(plainSelect)
  assert.deepEqual(JSON.parse(JSON.stringify(plainSelect[1])), {
    sessionId: 'sess-9',
    provider: 'moonshot',
    model: 'kimi-k2',
  })

  // 4. Hosts without the model API render no picker but still send the prompt.
  const legacy = await runScenario({ withModelApi: false })
  assert.equal(legacy.modelSelectFound, false)
  assert.equal(legacy.pickerRowFound, false)
  assert.equal(legacy.sessionEvents.some(event => event[0] === 'prompt'), true)

  // 5. A failing selectModel aborts the send and surfaces the kickoff error.
  const failing = await runScenario({
    pickModelValue: '["deepseek","deepseek-reasoner"]',
    selectModelError: 'model unavailable',
  })
  assert.equal(failing.sessionEvents.some(event => event[0] === 'selectModel'), true)
  assert.equal(failing.sessionEvents.some(event => event[0] === 'prompt'), false)
  assert.equal(failing.finalStatus, 'done')
  assert.ok(failing.finalError.includes('model unavailable'), `expected kickoff error, got: ${failing.finalError}`)

  // 6. Skipping the send still applies the picked model to the session the
  // workspace lands on, without sending any prompt.
  const skipped = await runScenario({
    confirmAction: 'skip',
    pickModelValue: '["deepseek","deepseek-reasoner"]',
    openSessionId: 'sess-opened',
  })
  const skipSelect = skipped.sessionEvents.find(event => event[0] === 'selectModel')
  assert.ok(skipSelect, 'skip path must still apply the picked model')
  assert.equal(skipSelect[1].sessionId, 'sess-opened')
  assert.equal(skipped.sessionEvents.some(event => event[0] === 'prompt'), false)
})
