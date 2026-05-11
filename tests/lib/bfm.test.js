const fs = require('fs')
const path = require('path')
const vm = require('vm')
const CodeMirror = require('codemirror')

require('codemirror/addon/runmode/runmode')
require('codemirror/addon/mode/overlay')
require('codemirror/mode/meta')
require('codemirror/mode/xml/xml')
require('codemirror/mode/markdown/markdown')
require('codemirror/mode/yaml/yaml')
require('codemirror/mode/gfm/gfm')
require('codemirror/mode/yaml-frontmatter/yaml-frontmatter')

function loadBrowserScript(relativePath) {
  const filename = path.join(__dirname, '..', '..', relativePath)
  const code = fs.readFileSync(filename, 'utf8')

  vm.runInNewContext(
    code,
    {
      CodeMirror,
      console
    },
    { filename }
  )
}

loadBrowserScript('extra_scripts/codemirror/mode/bfm/bfm.js')

function runBfm(markdown) {
  const tokens = []

  CodeMirror.runMode(markdown, 'text/x-bfm', (token, style, line, start) => {
    if (token !== '\n') {
      tokens.push({ token, style, line, start })
    }
  })

  return tokens
}

it('does not apply inline formatting styles inside inline code', () => {
  const tokens = runBfm(
    [
      '- Delete branches: `git remote prune origin',
      '`',
      '',
      "- See local-only branches: `git branch -vv | grep 'origin/.*: gone]' | awk '{print $1}'`"
    ].join('\n')
  )
  const inlineCodeTokens = tokens.filter(
    token => token.style && token.style.indexOf('comment') !== -1
  )
  const formattedCodeTokens = inlineCodeTokens.filter(token =>
    /\b(em|strong|strikethrough|link|image|builtin)\b/.test(token.style)
  )

  expect(inlineCodeTokens.length).toBeGreaterThan(0)
  expect(formattedCodeTokens).toEqual([])
})
