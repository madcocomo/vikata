import type { GameState } from '../models'
import { buildEmbeddedGraph } from './embedding'
import { deriveVectorAnalysis } from './faces'
import type { VectorAnalysis } from './types'

const analysisCache = new WeakMap<GameState, VectorAnalysis>()

export function analyzeVectorState(state: GameState): VectorAnalysis {
  const cached = analysisCache.get(state)
  if (cached) return cached
  const analysis = state.edges.length === 0 ? analyzeEdgelessState(state) : deriveVectorAnalysis(state, buildEmbeddedGraph(state))
  analysisCache.set(state, analysis)
  return analysis
}

function analyzeEdgelessState(state: GameState): VectorAnalysis {
  const graph = buildEmbeddedGraph(state)
  return {
    graph,
    halfEdges: {},
    boundaryWalks: [],
    faces: [{ id: 'face:unbounded', unbounded: true, boundaryWalkIds: [] }],
    nodeFaceIds: Object.fromEntries(state.nodes.map((node) => [node.id, ['face:unbounded']]))
  }
}
