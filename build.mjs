import assert from 'node:assert/strict'
import { copyFile, mkdir, readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
assert.equal(manifest.name, 'dsh-dev-dashboard')
assert.equal(manifest.version, '1.4.0')
assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
assert.equal(manifest.exports['.'], './dist/index.js')
assert.equal(manifest.exports['./client'], './dist/client.js')

const patch = JSON.parse(await readFile(join(root, 'cordis.patch.yml'), 'utf8'))
assert.ok(Array.isArray(patch) && patch.length > 0)
const ids = new Set()
for (const operation of patch) {
  assert.deepEqual(Object.keys(operation), ['insert'])
  assert.ok(Array.isArray(operation.insert) && operation.insert.length > 0)
  for (const row of operation.insert) {
    assert.ok(row.id.startsWith(`${manifest.name}:`))
    assert.ok(!ids.has(row.id))
    ids.add(row.id)
    assert.equal(row.name, manifest.name)
    assert.notEqual(row.group, true)
  }
}

await mkdir(join(root, 'dist'), { recursive: true })
const FILES = (await readdir(join(root, 'src'))).filter(file => file.endsWith('.js')).sort()
for (const file of FILES) {
  const relativeDist = `dist/${file}`
  assert.ok(manifest.files.includes(relativeDist), `package.json files missing ${relativeDist}`)
  await copyFile(join(root, `src/${file}`), join(root, relativeDist))
  assert.equal(await readFile(join(root, relativeDist), 'utf8'), await readFile(join(root, `src/${file}`), 'utf8'))
}
console.log(`Built ${manifest.name}@${manifest.version}`)
