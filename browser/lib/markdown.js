import markdownit from 'markdown-it'
import sanitize from './markdown-it-sanitize-html'
import emoji from 'markdown-it-emoji'
import math from '@rokt33r/markdown-it-math'
import mdurl from 'mdurl'
import smartArrows from 'markdown-it-smartarrows'
import markdownItTocAndAnchor from '@hikerpig/markdown-it-toc-and-anchor'
import _ from 'lodash'
import ConfigManager from 'browser/main/lib/ConfigManager'
import katex from 'katex'
import { escapeHtmlCharacters, lastFindInArray } from './utils'

function skipWhitespace(str, index) {
  while (index < str.length && /\s/.test(str[index])) {
    index++
  }
  return index
}

function readBalancedGroup(str, index, open = '{', close = '}') {
  index = skipWhitespace(str, index)
  if (str[index] !== open) {
    return null
  }

  let depth = 0
  for (let i = index; i < str.length; i++) {
    if (str[i] === '\\') {
      i++
      continue
    }

    if (str[i] === open) {
      depth++
    } else if (str[i] === close) {
      depth--
      if (depth === 0) {
        return {
          value: str.slice(index + 1, i),
          end: i + 1
        }
      }
    }
  }

  return null
}

function readMacroName(str, index) {
  index = skipWhitespace(str, index)
  if (str[index] === '{') {
    const group = readBalancedGroup(str, index)
    if (group == null) {
      return null
    }
    return {
      value: group.value.trim(),
      end: group.end
    }
  }

  if (str[index] !== '\\') {
    return null
  }

  let end = index + 1
  if (/[a-zA-Z]/.test(str[end])) {
    while (end < str.length && /[a-zA-Z]/.test(str[end])) {
      end++
    }
  } else {
    end++
  }

  return {
    value: str.slice(index, end),
    end
  }
}

function readOptionalArgument(str, index) {
  index = skipWhitespace(str, index)
  if (str[index] !== '[') {
    return null
  }
  return readBalancedGroup(str, index, '[', ']')
}

function parseLatexMacroDefinition(line) {
  const value = line.trim()
  if (!value || value[0] === '%') {
    return null
  }

  const operatorMatch = value.match(/^\\[Dd]eclare[Mm]ath[Oo]perator\*?/)
  if (operatorMatch != null) {
    let index = operatorMatch[0].length
    const name = readMacroName(value, index)
    if (name == null) {
      return null
    }
    index = name.end
    const body = readBalancedGroup(value, index)
    if (body == null) {
      return null
    }

    return {
      name: name.value,
      body: `${
        operatorMatch[0].endsWith('*') ? '\\operatorname*' : '\\operatorname'
      }{${body.value}}`
    }
  }

  const newCommandMatch = value.match(/^\\(?:re)?newcommand\*?/)
  if (newCommandMatch != null) {
    let index = newCommandMatch[0].length
    const name = readMacroName(value, index)
    if (name == null) {
      return null
    }
    index = name.end

    let optionalArgument = readOptionalArgument(value, index)
    if (optionalArgument != null) {
      index = optionalArgument.end
      optionalArgument = readOptionalArgument(value, index)
      if (optionalArgument != null) {
        index = optionalArgument.end
      }
    }

    const body = readBalancedGroup(value, index)
    if (body == null) {
      return null
    }

    return {
      name: name.value,
      body: body.value
    }
  }

  const defMatch = value.match(/^\\g?def/)
  if (defMatch != null) {
    let index = defMatch[0].length
    const name = readMacroName(value, index)
    if (name == null) {
      return null
    }
    index = name.end

    const bodyStart = value.indexOf('{', index)
    if (bodyStart === -1) {
      return null
    }

    const body = readBalancedGroup(value, bodyStart)
    if (body == null) {
      return null
    }

    return {
      name: name.value,
      body: body.value
    }
  }

  const colonIndex = value.indexOf(':')
  if (colonIndex > 0) {
    const name = value.slice(0, colonIndex).trim()
    const body = value.slice(colonIndex + 1).trim()
    if (name[0] === '\\' && body) {
      return { name, body }
    }
  }

  return null
}

export function parseKatexMacros(customMacros) {
  if (!_.isString(customMacros)) {
    return {}
  }

  const value = customMacros.trim()
  if (!value) {
    return {}
  }

  if (value[0] === '{') {
    try {
      const parsed = JSON.parse(value)
      if (_.isPlainObject(parsed)) {
        return Object.keys(parsed).reduce((macros, key) => {
          if (_.isString(parsed[key])) {
            macros[key] = parsed[key]
          }
          return macros
        }, {})
      }
    } catch (err) {
      return {}
    }
  }

  return value.split(/\r?\n/).reduce((macros, line) => {
    const macro = parseLatexMacroDefinition(line)
    if (macro != null) {
      macros[macro.name] = macro.body
    }
    return macros
  }, {})
}

function createGutter(str, firstLineNumber) {
  if (Number.isNaN(firstLineNumber)) firstLineNumber = 1
  const lastLineNumber = (str.match(/\n/g) || []).length + firstLineNumber - 1
  const lines = []
  for (let i = firstLineNumber; i <= lastLineNumber; i++) {
    lines.push('<span class="CodeMirror-linenumber">' + i + '</span>')
  }
  return (
    '<span class="lineNumber CodeMirror-gutters">' + lines.join('') + '</span>'
  )
}

class Markdown {
  constructor(options = {}) {
    const config = ConfigManager.get()
    const defaultOptions = {
      typographer: config.preview.smartQuotes,
      linkify: true,
      html: true,
      xhtmlOut: true,
      breaks: config.preview.breaks,
      sanitize: 'STRICT',
      onFence: () => {}
    }

    const updatedOptions = Object.assign(defaultOptions, options)
    const katexMacros = parseKatexMacros(
      updatedOptions.latexMacros || config.preview.latexMacros
    )
    const katexOptions = {
      macros: katexMacros
    }
    this.md = markdownit(updatedOptions)
    this.md.linkify.set({ fuzzyLink: false })

    if (updatedOptions.sanitize !== 'NONE') {
      const allowedTags = [
        'iframe',
        'input',
        'b',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'h7',
        'h8',
        'br',
        'b',
        'i',
        'strong',
        'em',
        'a',
        'pre',
        'code',
        'img',
        'tt',
        'div',
        'ins',
        'del',
        'sup',
        'sub',
        'p',
        'ol',
        'ul',
        'table',
        'thead',
        'tbody',
        'tfoot',
        'blockquote',
        'dl',
        'dt',
        'dd',
        'kbd',
        'q',
        'samp',
        'var',
        'hr',
        'ruby',
        'rt',
        'rp',
        'li',
        'tr',
        'td',
        'th',
        's',
        'strike',
        'summary',
        'details'
      ]
      const allowedAttributes = [
        'abbr',
        'accept',
        'accept-charset',
        'accesskey',
        'action',
        'align',
        'alt',
        'axis',
        'border',
        'cellpadding',
        'cellspacing',
        'char',
        'charoff',
        'charset',
        'checked',
        'clear',
        'cols',
        'colspan',
        'color',
        'compact',
        'coords',
        'datetime',
        'dir',
        'disabled',
        'enctype',
        'for',
        'frame',
        'headers',
        'height',
        'hreflang',
        'hspace',
        'ismap',
        'label',
        'lang',
        'maxlength',
        'media',
        'method',
        'multiple',
        'name',
        'nohref',
        'noshade',
        'nowrap',
        'open',
        'prompt',
        'readonly',
        'rel',
        'rev',
        'rows',
        'rowspan',
        'rules',
        'scope',
        'selected',
        'shape',
        'size',
        'span',
        'start',
        'summary',
        'tabindex',
        'target',
        'title',
        'type',
        'usemap',
        'valign',
        'value',
        'vspace',
        'width',
        'itemprop'
      ]

      if (updatedOptions.sanitize === 'ALLOW_STYLES') {
        allowedTags.push('style')
        allowedAttributes.push('style')
      }

      // Sanitize use rinput before other plugins
      this.md.use(sanitize, {
        allowedTags,
        allowedAttributes: {
          '*': allowedAttributes,
          a: ['href'],
          div: ['itemscope', 'itemtype'],
          blockquote: ['cite'],
          del: ['cite'],
          ins: ['cite'],
          q: ['cite'],
          img: ['src', 'width', 'height'],
          iframe: ['src', 'width', 'height', 'frameborder', 'allowfullscreen'],
          input: ['type', 'id', 'checked']
        },
        allowedIframeHostnames: ['www.youtube.com'],
        selfClosing: ['img', 'br', 'hr', 'input'],
        allowedSchemes: ['http', 'https', 'ftp', 'mailto'],
        allowedSchemesAppliedToAttributes: ['href', 'src', 'cite'],
        allowProtocolRelative: true
      })
    }

    this.md.use(emoji, {
      shortcuts: {}
    })
    this.md.use(math, {
      inlineOpen: config.preview.latexInlineOpen,
      inlineClose: config.preview.latexInlineClose,
      blockOpen: config.preview.latexBlockOpen,
      blockClose: config.preview.latexBlockClose,
      inlineRenderer: function(str) {
        let output = ''
        try {
          output = katex.renderToString(str.trim(), katexOptions)
        } catch (err) {
          output = `<span class="katex-error">${err.message}</span>`
        }
        return output
      },
      blockRenderer: function(str) {
        let output = ''
        try {
          output = katex.renderToString(
            str.trim(),
            Object.assign({}, katexOptions, { displayMode: true })
          )
        } catch (err) {
          output = `<div class="katex-error">${err.message}</div>`
        }
        return output
      }
    })
    this.md.use(require('markdown-it-imsize'))
    this.md.use(require('markdown-it-footnote'))
    this.md.use(require('markdown-it-multimd-table'))
    this.md.use(require('@enyaxu/markdown-it-anchor'), {
      slugify: require('./slugify')
    })
    this.md.use(require('markdown-it-kbd'))
    this.md.use(require('markdown-it-admonition'), {
      types: [
        'note',
        'hint',
        'attention',
        'caution',
        'danger',
        'error',
        'quote',
        'abstract',
        'question'
      ]
    })
    this.md.use(require('markdown-it-abbr'))
    this.md.use(require('markdown-it-sub'))
    this.md.use(require('markdown-it-sup'))

    this.md.use(md => {
      markdownItTocAndAnchor(md, {
        toc: true,
        tocPattern: /\[TOC\]/i,
        anchorLink: false,
        appendIdToHeading: false
      })

      md.renderer.rules.toc_open = () => '<div class="markdownIt-TOC-wrapper">'
      md.renderer.rules.toc_close = () => '</div>'
    })

    this.md.use(require('./markdown-it-deflist'))
    this.md.use(require('./markdown-it-frontmatter'))

    this.md.use(
      require('./markdown-it-fence'),
      {
        chart: token => {
          if (token.parameters.hasOwnProperty('yaml')) {
            token.parameters.format = 'yaml'
          }

          updatedOptions.onFence('chart', token.parameters.format)

          return `<pre class="fence" data-line="${token.map[0]}">
            <span class="filename">${token.fileName}</span>
            <div class="chart" data-height="${
              token.parameters.height
            }" data-format="${token.parameters.format || 'json'}">${
            token.content
          }</div>
          </pre>`
        },
        flowchart: token => {
          updatedOptions.onFence('flowchart')

          return `<pre class="fence" data-line="${token.map[0]}">
            <span class="filename">${token.fileName}</span>
            <div class="flowchart" data-height="${token.parameters.height}">${token.content}</div>
          </pre>`
        },
        gallery: token => {
          const content = token.content
            .split('\n')
            .slice(0, -1)
            .map(line => {
              const match = /!\[[^\]]*]\(([^\)]*)\)/.exec(line)
              if (match) {
                return mdurl.encode(match[1])
              } else {
                return mdurl.encode(line)
              }
            })
            .join('\n')

          return `<pre class="fence" data-line="${token.map[0]}">
              <span class="filename">${token.fileName}</span>
              <div class="gallery" data-autoplay="${token.parameters.autoplay}" data-height="${token.parameters.height}">${content}</div>
            </pre>`
        },
        mermaid: token => {
          updatedOptions.onFence('mermaid')

          return `<pre class="fence" data-line="${token.map[0]}">
            <span class="filename">${token.fileName}</span>
            <div class="mermaid" data-height="${token.parameters.height}">${token.content}</div>
          </pre>`
        },
        sequence: token => {
          updatedOptions.onFence('sequence')

          return `<pre class="fence" data-line="${token.map[0]}">
            <span class="filename">${token.fileName}</span>
            <div class="sequence" data-height="${token.parameters.height}">${token.content}</div>
          </pre>`
        }
      },
      token => {
        updatedOptions.onFence('code', token.langType)

        return `<pre class="code CodeMirror" data-line="${token.map[0]}">
          <span class="filename">${token.fileName}</span>
          ${createGutter(token.content, token.firstLineNumber)}
          <code class="${token.langType}">${token.content}</code>
        </pre>`
      }
    )

    const deflate = require('markdown-it-plantuml/lib/deflate')
    const plantuml = require('markdown-it-plantuml')
    const plantUmlStripTrailingSlash = url =>
      url.endsWith('/') ? url.slice(0, -1) : url
    const plantUmlServerAddress = plantUmlStripTrailingSlash(
      config.preview.plantUMLServerAddress
    )
    const parsePlantUml = function(umlCode, openMarker, closeMarker, type) {
      const s = unescape(encodeURIComponent(umlCode))
      const zippedCode = deflate.encode64(
        deflate.zip_deflate(`${openMarker}\n${s}\n${closeMarker}`, 9)
      )
      return `${plantUmlServerAddress}/${type}/${zippedCode}`
    }

    this.md.use(plantuml, {
      generateSource: umlCode =>
        parsePlantUml(umlCode, '@startuml', '@enduml', 'svg')
    })

    // Ditaa support. PlantUML server doesn't support Ditaa in SVG, so we set the format as PNG at the moment.
    this.md.use(plantuml, {
      openMarker: '@startditaa',
      closeMarker: '@endditaa',
      generateSource: umlCode =>
        parsePlantUml(umlCode, '@startditaa', '@endditaa', 'png')
    })

    // Mindmap support
    this.md.use(plantuml, {
      openMarker: '@startmindmap',
      closeMarker: '@endmindmap',
      generateSource: umlCode =>
        parsePlantUml(umlCode, '@startmindmap', '@endmindmap', 'svg')
    })

    // WBS support
    this.md.use(plantuml, {
      openMarker: '@startwbs',
      closeMarker: '@endwbs',
      generateSource: umlCode =>
        parsePlantUml(umlCode, '@startwbs', '@endwbs', 'svg')
    })

    // Gantt support
    this.md.use(plantuml, {
      openMarker: '@startgantt',
      closeMarker: '@endgantt',
      generateSource: umlCode =>
        parsePlantUml(umlCode, '@startgantt', '@endgantt', 'svg')
    })

    // Override task item
    this.md.block.ruler.at('paragraph', function(
      state,
      startLine /*, endLine */
    ) {
      let content, terminate, i, l, token
      let nextLine = startLine + 1
      const terminatorRules = state.md.block.ruler.getRules('paragraph')
      const endLine = state.lineMax

      // jump line-by-line until empty one or EOF
      for (; nextLine < endLine && !state.isEmpty(nextLine); nextLine++) {
        // this would be a code block normally, but after paragraph
        // it's considered a lazy continuation regardless of what's there
        if (state.sCount[nextLine] - state.blkIndent > 3) {
          continue
        }

        // quirk for blockquotes, this line should already be checked by that rule
        if (state.sCount[nextLine] < 0) {
          continue
        }

        // Some tags can terminate paragraph without empty line.
        terminate = false
        for (i = 0, l = terminatorRules.length; i < l; i++) {
          if (terminatorRules[i](state, nextLine, endLine, true)) {
            terminate = true
            break
          }
        }
        if (terminate) {
          break
        }
      }

      content = state
        .getLines(startLine, nextLine, state.blkIndent, false)
        .trim()

      state.line = nextLine

      token = state.push('paragraph_open', 'p', 1)
      token.map = [startLine, state.line]

      if (state.parentType === 'list') {
        const match = content.match(/^\[( |x)\] ?(.+)/i)
        if (match) {
          const liToken = lastFindInArray(
            state.tokens,
            token => token.type === 'list_item_open'
          )
          if (liToken) {
            if (!liToken.attrs) {
              liToken.attrs = []
            }
            if (config.preview.lineThroughCheckbox) {
              liToken.attrs.push([
                'class',
                `taskListItem${match[1] !== ' ' ? ' checked' : ''}`
              ])
            } else {
              liToken.attrs.push(['class', 'taskListItem'])
            }
          }
          content = `<label class='taskListItem${
            match[1] !== ' ' ? ' checked' : ''
          }' for='checkbox-${startLine + 1}'><input type='checkbox'${
            match[1] !== ' ' ? ' checked' : ''
          } id='checkbox-${startLine + 1}'/> ${content.substring(
            4,
            content.length
          )}</label>`
        }
      }

      token = state.push('inline', '', 0)
      token.content = content
      token.map = [startLine, state.line]
      token.children = []

      token = state.push('paragraph_close', 'p', -1)

      return true
    })

    this.md.renderer.rules.code_inline = function(tokens, idx) {
      const token = tokens[idx]

      return (
        '<code class="inline">' +
        escapeHtmlCharacters(token.content) +
        '</code>'
      )
    }

    if (config.preview.smartArrows) {
      this.md.use(smartArrows)
    }

    // Add line number attribute for scrolling
    const originalRender = this.md.renderer.render
    this.md.renderer.render = (tokens, options, env) => {
      tokens.forEach(token => {
        switch (token.type) {
          case 'blockquote_open':
          case 'dd_open':
          case 'dt_open':
          case 'heading_open':
          case 'list_item_open':
          case 'paragraph_open':
          case 'table_open':
            if (token.map) {
              token.attrPush(['data-line', token.map[0]])
            }
        }
      })
      const result = originalRender.call(this.md.renderer, tokens, options, env)
      return result
    }
    // FIXME We should not depend on global variable.
    window.md = this.md
  }

  render(content) {
    if (!_.isString(content)) content = ''
    return this.md.render(content)
  }
}

export default Markdown
