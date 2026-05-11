jest.mock('electron', () => ({
  remote: {
    app: {
      getAppPath: () => '/tmp/boostnote',
      getPath: () => '/tmp/boostnote'
    }
  }
}))
jest.mock('browser/lib/markdown', () => jest.fn(), { virtual: true })
jest.mock('browser/main/lib/dataApi/attachmentManagement', () => ({}), {
  virtual: true
})
jest.mock(
  'browser/lib/utils',
  () => ({
    escapeHtmlCharacters: value => value
  }),
  { virtual: true }
)

const { buildStyle } = require('browser/main/lib/dataApi/formatHTML')

it('should wrap long code lines when exporting for print', function() {
  const style = buildStyle(
    ['helvetica'],
    14,
    ['monospace'],
    false,
    false,
    'default',
    false,
    '',
    false
  )

  expect(style).toContain('@media print')
  expect(style).toContain('pre.code,')
  expect(style).toContain('pre.fence code {')
  expect(style).toContain('white-space: pre-wrap;')
  expect(style).toContain('overflow-wrap: break-word;')
  expect(style).toContain('word-break: break-word;')
})
