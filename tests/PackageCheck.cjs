// Run after Build.cmd. No client process or personal settings needed.
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const src = path.resolve(__dirname, '../src')
const build = path.resolve(__dirname, '../build')
const runtime = fs.readdirSync(src).filter(file => /\.(css|cjs)$/.test(file))
for (const name of runtime) {
  const built = fs.readFileSync(path.join(build, name))
  assert.ok(built.equals(fs.readFileSync(path.join(src, name))), name + ' missing or stale')
}
for (const name of ['Sakura53.exe', 'ShellIcon.exe', 'SakuraCare.exe']) {
  assert.ok(fs.statSync(path.join(build, name)).size > 0, name)
}

const { design } = require('../build/Design.cjs')
const base = design()
assert.match(base.data, /background-image:linear-gradient\(120deg,/)
assert.doesNotMatch(base.data, /url\(|file:|base64/i)
assert.equal(design({light: 'builtin'}).data, base.data)
assert.match(design({zoom: 125}).style, /background-size:125vw 125vh/)
assert.match(design({night: true, nightZoom: 140}).style, /background-size:140vw 140vh/)
assert.throws(() => design({light: '../invalid'}), /id/)
assert.deepEqual(design({pause: true}), {data: '', style: ''})
console.log('Build, default background, zoom and pause OK')
