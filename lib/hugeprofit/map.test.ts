// Run: npm test. Plain asserts over CRM → domain field mapping.
import assert from 'node:assert/strict'
import { toPlainText } from '@/lib/hugeprofit/map'

// The shape the CRM editor actually saves (dev and live feeds, 2026-12-17).
assert.equal(toPlainText('<p>Перший рядок. <br>Другий рядок.</p>'), 'Перший рядок.\nДругий рядок.')
assert.equal(toPlainText('<p>a</p><p>b</p>'), 'a\nb')
assert.equal(toPlainText('a<br/>b<BR />c'), 'a\nb\nc')
assert.equal(toPlainText('<p><b>жирний</b> <span style="x">текст</span></p>'), 'жирний текст')
assert.equal(toPlainText('a\n\n\n\nb'), 'a\n\nb')
assert.equal(toPlainText('Plain text\nstays.'), 'Plain text\nstays.')
for (const empty of [null, undefined, '', '  ', '<p></p>', '<p><br></p>']) assert.equal(toPlainText(empty), null)

console.log('map: ok')
