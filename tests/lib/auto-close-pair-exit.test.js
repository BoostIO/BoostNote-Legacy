import {
  getAutoClosePairExitChar,
  getClosingPairChars
} from 'browser/lib/autoClosePairExit'

const pairs = '()[]{}\'\'""$$**``~~__'

test('extracts closing characters from CodeMirror auto-close pairs', () => {
  expect(getClosingPairChars(pairs)).toEqual([
    ')',
    ']',
    '}',
    "'",
    '"',
    '$',
    '*',
    '`',
    '~',
    '_'
  ])
})

test('returns the auto-close pair character at the cursor', () => {
  expect(getAutoClosePairExitChar('"hello"', 6, pairs)).toBe('"')
  expect(getAutoClosePairExitChar('(value)', 6, pairs)).toBe(')')
})

test('does not exit when the next character is not an auto-close pair', () => {
  expect(getAutoClosePairExitChar('"hello"', 3, pairs)).toBeNull()
  expect(getAutoClosePairExitChar('hello', 5, pairs)).toBeNull()
  expect(getAutoClosePairExitChar('hello', 0, null)).toBeNull()
})
