import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerWebMcpTools } from '../src/lib/webmcp.ts'

test('registerWebMcpTools registers 4 local tools with AbortSignal and executes them client-side', async () => {
  const registered = []
  const cleanup = registerWebMcpTools({
    registerTool(tool, options) {
      registered.push({ tool, signal: options?.signal })
    },
  })

  assert.equal(registered.length, 4)
  assert.deepEqual(
    registered.map((r) => r.tool.name),
    ['list_suites', 'search_tools', 'check_conversion_support', 'navigate_to_tool'],
  )

  for (const entry of registered) {
    assert.ok(entry.tool.description.length > 10)
    assert.equal(entry.tool.inputSchema.type, 'object')
    assert.equal(entry.signal?.aborted, false)
  }

  const suitesRes = JSON.parse(await registered[0].tool.execute({}))
  assert.equal(suitesRes.zeroUploads, true)
  assert.equal(suitesRes.suites.length, 4)

  const searchRes = JSON.parse(await registered[1].tool.execute({ query: 'passport', limit: 5 }))
  assert.ok(searchRes.tools.some((t) => t.path.includes('passport')))

  const convRes = JSON.parse(await registered[2].tool.execute({ source: 'png', target: 'jpg' }))
  assert.equal(convRes.supported, true)
  assert.equal(convRes.path, '/convert/png-to-jpg/')
  assert.equal(convRes.clientSideOnly, true)

  cleanup()
  for (const entry of registered) {
    assert.equal(entry.signal?.aborted, true)
  }
})
