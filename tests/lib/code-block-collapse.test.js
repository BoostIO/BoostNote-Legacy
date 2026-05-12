import {
  CODE_BLOCK_COLLAPSE_LINE_THRESHOLD,
  countCodeBlockLines,
  shouldCollapseCodeBlock
} from 'browser/lib/codeBlockCollapse'

test('counts code block lines without counting a trailing newline as extra', () => {
  expect(countCodeBlockLines('')).toBe(0)
  expect(countCodeBlockLines('one')).toBe(1)
  expect(countCodeBlockLines('one\ntwo\n')).toBe(2)
  expect(countCodeBlockLines('one\r\ntwo\r\nthree')).toBe(3)
})

test('collapses only blocks longer than the threshold', () => {
  const thresholdBlock = Array(CODE_BLOCK_COLLAPSE_LINE_THRESHOLD)
    .fill('line')
    .join('\n')
  const longBlock = `${thresholdBlock}\nline`

  expect(shouldCollapseCodeBlock(thresholdBlock)).toBe(false)
  expect(shouldCollapseCodeBlock(longBlock)).toBe(true)
})
