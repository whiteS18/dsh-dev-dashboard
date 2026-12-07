# AGENTS.md

## 构建与验证

- `npm run check` = `node ./build.mjs` + `node --check` 所有 `dist/*.js` + 全部 `test/*.test.mjs`。
  **改 `src/` 后必须跑 `npm run check`**，不要单独 `node --check src/x.js` 了事——`check` 会先重建 `dist/`。
- `node build.mjs` 校验 `package.json`/`cordis.patch.yml` 结构，把 `src/*.js` 复制到 `dist/`（`client.js` 例外，见下），并断言 `files` 字段覆盖每个产物。**新增 `src/*.js` 时必须同步把 `dist/<file>` 加进 `package.json` 的 `files` 和 `check` 脚本**，否则 build 直接断言失败。
- `workflow.test.mjs` 需要"真源"`git-workflow-mcp/prompt-templates.mjs`。解析顺序：`loadPromptTemplates({promptTemplatesPath})` 参数 > `DSH_PROMPT_TEMPLATES_PATH` / `GIT_WORKFLOW_PROMPT_TEMPLATES_PATH` 环境变量 > `<defaultProjectBaseDir()>/git-workflow-mcp/prompt-templates.mjs`（即 `~/project/git-workflow-mcp`）。仓库不在该位置时，设环境变量或建目录联接；`host.test.mjs` 用的是 `<repo>/../git-workflow-mcp` 平级目录约定。

## 源码结构约定

- `src/client.js` 只是**装配壳**：`__ModuleLoader__` 工厂头尾 + 一串 `/* include: ./client/<name>.js */` 标记 + 一个 `/* __RICH_TEXT_MODULE__ */` 标记。`build.mjs` 按标记顺序把 `src/client/*.js` 分片拼成 `dist/client.js`。
- `src/client/*.js` 是**同一工厂作用域内的代码片段**：禁止 `import`/`export`、禁止顶层副作用；跨分片直接引用彼此的顶层函数/常量即可。分片按职责划分（i18n / primitives / format / markdown / links / workflow-orders / prompts / issues / repos / pullrequests / accounts / styles）。改 client 代码时改分片，不要把大段代码塞回 `client.js`。
- `src/rich-text.js` 是共享富文本管线（HTML/JsonML → Markdown）。`codeup.js` 正常 `import`；client bundle 通过 `__RICH_TEXT_MODULE__` 标记内联它（build 剥掉 `export`）。**不要在任何分片或 codeup.js 里再复制富文本逻辑**；注意 rich-text.js 的注释里不要出现标记字面量，否则 build 断言误报。
- `src/clone.js` 只有 `createCloneService` 工厂；纯辅助函数在 `src/clone-utils.js`（路径/URL/分支清洗、exp 例外、worktree 解析、脱敏）。跨模块再导出集中在 `clone.js` 顶部。
- `test/split-metrics.test.mjs` 对每个受管函数测 ≤50 行 / ≤3 个位置参数。它现在扫 `client.js` + `src/client/*.js` 与 `clone.js` + `clone-utils.js` 的拼接行流——**按文件名定位函数的指标测试，重构文件结构时必须同步更新**。

## 经验教训（历史踩坑）

1. **一次性产物不入库**：`.openidea/`（IDE 用户态）、`test/repro-dropdown.html`（手工复现页）曾被 `"quick update"` 式无说明提交混入仓库。提交前 `git status` 全量过目；IDE 目录进 `.gitignore`，复现用例写成正式测试。
2. **禁止复制粘贴大段管线**：同一套富文本规范化曾被复制 3 份（codeup.js、client.js、外部 mcp 项目），其中第三份是正则剥标签的弱化分叉版，丢表格/代码块。无 ESM 的 bundle 环境用构建期内联共享源，而不是再拷贝一份。
3. **同一模块导入方式必须统一**：静态 import 与"env 覆盖的动态 import"混用会在覆盖生效时产生版本撕裂（两个副本函数行为不同）。
4. **vendor/自有模块分目录**：项目自有模块不要放进 vendor 目录（如 `lib/`），否则同步上游时无法干净 diff。
5. **指标测试按文件名定位函数**：拆分文件后必须同步更新定位逻辑，否则重构本身会把测试打红。
6. **分支名比较要考虑大小写**：Windows 下 refs 大小写不敏感、目录不能并存 `feat/X` 与 `Feat/x`，claim/复用判断用 `sameBranchName()`（clone-utils.js）而不是 `===`。
7. **环境相关路径解析**：依赖"兄弟目录/固定 base 目录"约定的测试在新机器上会假失败，优先用显式参数或环境变量，并在文档里写清解析顺序。
