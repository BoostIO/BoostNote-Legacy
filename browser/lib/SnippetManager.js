import crypto from 'crypto'
import fs from 'fs'
import consts from './consts'

class SnippetManager {
  constructor() {
    this.defaultSnippet = [
      {
        id: crypto.randomBytes(16).toString('hex'),
        name: 'Dummy text',
        prefix: ['lorem', 'ipsum'],
        content:
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'
      }
    ]
    this.snippets = []
    this.activeTabStops = null
    this.expandSnippet = this.expandSnippet.bind(this)
    this.moveToNextTabStop = this.moveToNextTabStop.bind(this)
    this.init = this.init.bind(this)
    this.assignSnippets = this.assignSnippets.bind(this)
  }

  init() {
    if (fs.existsSync(consts.SNIPPET_FILE)) {
      try {
        this.snippets = JSON.parse(
          fs.readFileSync(consts.SNIPPET_FILE, { encoding: 'UTF-8' })
        )
      } catch (error) {
        console.log('Error while parsing snippet file')
      }
      return
    }
    fs.writeFileSync(
      consts.SNIPPET_FILE,
      JSON.stringify(this.defaultSnippet, null, 4),
      'utf8'
    )
    this.snippets = this.defaultSnippet
  }

  assignSnippets(snippets) {
    this.snippets = snippets
  }

  getDollarTabStop(content, index) {
    if (content[index] !== '$' || content[index - 1] === '\\') {
      return null
    }

    const final = content[index + 1] === '$'
    const length = final ? 2 : 1
    const previousChar = content[index - 1]
    const nextChar = content[index + length]

    if (previousChar && previousChar.match(/[A-Za-z0-9_]/)) {
      return null
    }

    if (nextChar && nextChar.match(/[A-Za-z0-9_{(]/)) {
      return null
    }

    return { final, length }
  }

  parseSnippetContent(content) {
    const legacyCursorString = ':{}'
    const tabStops = []
    let parsedContent = ''
    let line = 0
    let ch = 0

    const appendChar = char => {
      parsedContent += char

      if (char === '\n') {
        line++
        ch = 0
      } else {
        ch++
      }
    }

    for (let i = 0; i < content.length; i++) {
      if (content.substr(i, legacyCursorString.length) === legacyCursorString) {
        tabStops.push({ line, ch, final: true })
        i += legacyCursorString.length - 1
        continue
      }

      const dollarTabStop = this.getDollarTabStop(content, i)

      if (dollarTabStop) {
        tabStops.push({ line, ch, final: dollarTabStop.final })
        i += dollarTabStop.length - 1
        continue
      }

      appendChar(content[i])
    }

    return { content: parsedContent, tabStops }
  }

  getAbsoluteTabStop(tabStop, from) {
    return {
      line: from.line + tabStop.line,
      ch: tabStop.line === 0 ? from.ch + tabStop.ch : tabStop.ch,
      final: tabStop.final
    }
  }

  clearActiveTabStops() {
    if (!this.activeTabStops) {
      return
    }

    this.activeTabStops.bookmarks.forEach(tabStop => {
      if (tabStop.bookmark && typeof tabStop.bookmark.clear === 'function') {
        tabStop.bookmark.clear()
      }
    })
    this.activeTabStops = null
  }

  setTabStops(cm, tabStops) {
    if (tabStops.length === 0) {
      return
    }

    const bookmarks = tabStops.map(tabStop => {
      const position = { line: tabStop.line, ch: tabStop.ch }

      return {
        position,
        final: tabStop.final,
        bookmark:
          typeof cm.setBookmark === 'function' ? cm.setBookmark(position) : null
      }
    })

    cm.setCursor(bookmarks[0].position)

    if (bookmarks.length > 1 && !bookmarks[0].final) {
      this.activeTabStops = {
        bookmarks,
        index: 0,
        cycle: bookmarks.every(tabStop => !tabStop.final)
      }
    }
  }

  moveToNextTabStop(cm) {
    if (!this.activeTabStops) {
      return false
    }

    const activeTabStops = this.activeTabStops
    let nextIndex = activeTabStops.index + 1

    if (nextIndex >= activeTabStops.bookmarks.length) {
      if (!activeTabStops.cycle) {
        this.clearActiveTabStops()
        return false
      }
      nextIndex = 0
    }

    const nextTabStop = activeTabStops.bookmarks[nextIndex]
    const position =
      nextTabStop.bookmark && typeof nextTabStop.bookmark.find === 'function'
        ? nextTabStop.bookmark.find()
        : nextTabStop.position

    if (!position) {
      this.clearActiveTabStops()
      return false
    }

    activeTabStops.index = nextIndex
    cm.setCursor(position)

    if (nextTabStop.final) {
      this.clearActiveTabStops()
    }

    return true
  }

  expandSnippet(wordBeforeCursor, cursor, cm) {
    for (let i = 0; i < this.snippets.length; i++) {
      if (this.snippets[i].prefix.indexOf(wordBeforeCursor.text) === -1) {
        continue
      }
      const snippet = this.parseSnippetContent(this.snippets[i].content)
      const tabStops = snippet.tabStops.map(tabStop => {
        return this.getAbsoluteTabStop(
          tabStop,
          wordBeforeCursor.range.from || cursor
        )
      })

      this.clearActiveTabStops()
      cm.replaceRange(
        snippet.content,
        wordBeforeCursor.range.from,
        wordBeforeCursor.range.to
      )
      this.setTabStops(cm, tabStops)
      return true
    }

    return false
  }
}

const manager = new SnippetManager()
export default manager
