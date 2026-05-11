'use strict'

module.exports = function htmlTableBlockPlugin(md) {
  const tableOpenRE = /^<table(?=(\s|>|$))/i
  const tableCloseRE = /<\/table\s*>/i

  function htmlTableBlock(state, startLine, endLine, silent) {
    if (!state.md.options.html) {
      return false
    }

    let pos = state.bMarks[startLine] + state.tShift[startLine]
    let max = state.eMarks[startLine]

    if (
      state.sCount[startLine] - state.blkIndent >= 4 ||
      state.src.charCodeAt(pos) !== 0x3c /* < */
    ) {
      return false
    }

    let lineText = state.src.slice(pos, max)
    if (!tableOpenRE.test(lineText)) {
      return false
    }

    if (silent) {
      return true
    }

    let nextLine = startLine
    let hasEndMarker = false

    for (; nextLine < endLine; nextLine++) {
      if (state.sCount[nextLine] < state.blkIndent) {
        break
      }

      pos = state.bMarks[nextLine] + state.tShift[nextLine]
      max = state.eMarks[nextLine]
      lineText = state.src.slice(pos, max)

      if (tableCloseRE.test(lineText)) {
        hasEndMarker = true
        nextLine++
        break
      }
    }

    if (!hasEndMarker) {
      return false
    }

    state.line = nextLine

    const token = state.push('html_block', '', 0)
    token.map = [startLine, nextLine]
    token.content = state.getLines(startLine, nextLine, state.blkIndent, true)

    return true
  }

  md.block.ruler.before('html_block', 'html_table_block', htmlTableBlock, {
    alt: ['paragraph', 'reference', 'blockquote']
  })
}
