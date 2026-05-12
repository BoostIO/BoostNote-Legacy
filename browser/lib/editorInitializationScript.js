export function runEditorInitializationScript(script, context) {
  const source = typeof script === 'string' ? script.trim() : ''
  if (source.length === 0) return null

  const { CodeMirror, editor } = context
  try {
    // User-supplied startup customization needs runtime evaluation.
    // eslint-disable-next-line no-new-func
    const init = new Function('CodeMirror', 'editor', 'cm', source)
    init(CodeMirror, editor, editor)
  } catch (err) {
    console.error('Editor initialization script failed:', err)
    return err
  }

  return null
}
