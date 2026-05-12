import { runEditorInitializationScript } from 'browser/lib/editorInitializationScript'

test('runs editor initialization script with CodeMirror and editor context', () => {
  const calls = []
  const CodeMirror = {
    Vim: {
      map: (...args) => calls.push(args)
    }
  }
  const editor = { id: 'editor' }

  const error = runEditorInitializationScript(
    "CodeMirror.Vim.map('kj', '<Esc>', 'insert'); editor.initialized = true",
    { CodeMirror, editor }
  )

  expect(error).toBeNull()
  expect(calls).toEqual([['kj', '<Esc>', 'insert']])
  expect(editor.initialized).toBe(true)
})

test('skips blank initialization script', () => {
  const context = { CodeMirror: {}, editor: {} }

  expect(runEditorInitializationScript('', context)).toBeNull()
  expect(runEditorInitializationScript('   ', context)).toBeNull()
  expect(runEditorInitializationScript(null, context)).toBeNull()
})

test('returns script errors instead of throwing during editor startup', () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {})

  const error = runEditorInitializationScript('throw new Error("bad init")', {
    CodeMirror: {},
    editor: {}
  })

  expect(error).toBeInstanceOf(Error)
  expect(error.message).toBe('bad init')
  expect(consoleError).toHaveBeenCalledTimes(1)

  consoleError.mockRestore()
})
