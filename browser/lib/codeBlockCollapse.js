export const CODE_BLOCK_COLLAPSE_LINE_THRESHOLD = 15

export function countCodeBlockLines(content) {
  if (content == null || content.length === 0) return 0

  const lines = content
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
  if (lines[lines.length - 1] === '') {
    return lines.length - 1
  }

  return lines.length
}

export function shouldCollapseCodeBlock(
  content,
  threshold = CODE_BLOCK_COLLAPSE_LINE_THRESHOLD
) {
  return countCodeBlockLines(content) > threshold
}
