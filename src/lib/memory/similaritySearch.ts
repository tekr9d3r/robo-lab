import type { MovementMemory } from './memoryTypes'

// Tokenize: lowercase, strip punctuation, split on whitespace
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
}

// Jaccard similarity between two token sets
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0
  const intersection = new Set([...a].filter((x) => b.has(x)))
  const union = new Set([...a, ...b])
  return intersection.size / union.size
}

// Find top-K relevant memories for a query, weighted by success rating
export function findRelevantMemories(
  query: string,
  memories: MovementMemory[],
  topK = 3
): MovementMemory[] {
  const queryTokens = new Set(tokenize(query))

  return memories
    .map((m) => ({
      memory: m,
      score: jaccard(queryTokens, new Set(m.commandNormalized)) * (0.5 + 0.5 * m.successRating),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((r) => r.memory)
}
