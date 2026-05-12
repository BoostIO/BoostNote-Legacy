export function getClosingPairChars(pairs) {
  if (pairs == null) return []

  const closingChars = []
  for (let index = 1; index < pairs.length; index += 2) {
    closingChars.push(pairs[index])
  }

  return closingChars
}

export function getAutoClosePairExitChar(line, cursorPosition, pairs) {
  if (line == null || cursorPosition == null) return null

  const nextChar = line.substr(cursorPosition, 1)
  if (nextChar === '') return null

  return getClosingPairChars(pairs).indexOf(nextChar) === -1 ? null : nextChar
}
