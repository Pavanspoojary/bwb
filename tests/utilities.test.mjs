import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanLink, csvTable, diffJson, joinTables, splitText } from '../src/components/utilities/logic.ts'

test('link cleanup preserves original encoding, repeated fields and fragments', () => {
  assert.deepEqual(cleanLink('https://example.org/x?UTM_source=A&v=%2f&v=+&gclid=B#?a#b'), {
    url: 'https://example.org/x?v=%2f&v=+#?a#b', removed: ['UTM_source','gclid'],
  })
  assert.equal(cleanLink('https://example.org/?fbclid=x#p').url, 'https://example.org/#p')
  assert.throws(() => cleanLink('file:///tmp'))
})

test('text splitting preserves whitespace and Unicode and bounds oversized words', () => {
  const s = 'hello 😀   world\nsupercalifragilistic'
  const parts = splitText(s, 6)
  assert.equal(parts.join(''), s)
  assert.equal(parts[0], 'hello ')
  assert.ok(parts.every(p => Array.from(p).length <= 6))
  assert.throws(() => splitText(s,0))
})

test('JSON differences distinguish null, missing keys, array positions and value types', () => {
  assert.deepEqual(diffJson('{"x":2,"b":1}','{"b":1,"x":2}'),[])
  const changes = diffJson('{"x":null,"a":[1,2]}','{"a":["1",3],"constructor":false}')
  assert.equal(changes.length,4)
  assert.ok(changes.includes('$["a"][0]  1 → "1"'))
  assert.throws(() => diffJson('{','{}'))
})

test('CSV matching keeps quoted commas and newlines and prevents duplicate matches', () => {
  const left = csvTable('\uFEFFid,name\r\n01,"Doe, Jane"\r\n02,Other')
  const right = csvTable('name,key,note\nTeam,01,"first\n""next"""\nTeam,1,A')
  const result = joinTables(left,right,0,1)
  assert.equal(result.count,1)
  assert.deepEqual(csvTable(result.csv),[['id','name','right.name','note'],['01','Doe, Jane','Team','first\n"next"']])
  assert.throws(() => joinTables(left,[...right,right[1]],0,1),/Duplicate/)
  assert.throws(() => csvTable('id,name\n1,"oops'))
  assert.ok(joinTables(left,csvTable('id,x\n01,=SUM(A1)'),0,0).csv.includes("'=SUM"))
})
