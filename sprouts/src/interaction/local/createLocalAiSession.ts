import { recordSproutsDebug } from '@/debug/sproutsDebug'
import { analyzeVectorState, applyMove, createInitialGameState, enumerateConnectablePairs, finishTurnOrDetectWinner, hasLegalMove, otherSide, pointAtPathLocation, remainingDegree, validateMoveDraft, type GameState, type MoveDraft, type PlayerSide, type ValidationResult } from '@/rules'
import type { GameSession, SessionAiAnimation, SessionPhase, SessionSnapshot, SubmitDraftResult } from '../contracts/session'
import { applyAIMoveDraft, resolveAIMoveDraft } from '../ai/driver'
import type { SelectAIOptions } from '../ai/selectMove'

export interface CreateLocalAiSessionOptions extends SelectAIOptions {
  humanSide?: PlayerSide
  aiMoveDurationMs?: number
  initialSprouts?: number
}

export function createLocalAiSession(options: CreateLocalAiSessionOptions = {}): GameSession {
  const humanSide = options.humanSide ?? 'black'
  const aiSide = otherSide(humanSide)
  const listeners = new Set<(snapshot: SessionSnapshot) => void>()
  const aiMoveDurationMs = options.aiMoveDurationMs ?? 600
  let disposed = false
  let animationTimer: ReturnType<typeof setTimeout> | null = null
  let snapshot = createSnapshot(createInitialGameState(options.initialSprouts), humanSide)

  if (humanSide === 'white') void playAiTurn()

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async submitDraft(draft) {
      assertActive(disposed)
      if (snapshot.state.currentTurn !== humanSide) return rejectDraft('INVALID_ENDPOINT', '还没轮到你')

      const validation = validateMoveDraft(snapshot.state, draft)
      recordSproutsDebug('move-validation', {
        mode: 'local-ai',
        state: snapshot.state,
        draft,
        validation
      })
      if (!validation.ok) {
        commit({ ...snapshot, lastValidation: validation, errorMessage: validation.message ?? '这条线不合法', recoverable: false, aiAnimation: createEmptyAnimation() })
        return { accepted: false, validation, snapshot }
      }

      const nextState = finishTurnOrDetectWinner(applyMove(snapshot.state, draft))
      commit({
        ...snapshot,
        state: nextState,
        phase: resolvePhase(nextState, humanSide),
        lastValidation: validation,
        errorMessage: '',
        recoverable: false,
        aiAnimation: createEmptyAnimation()
      })

      if (nextState.status === 'playing' && nextState.currentTurn === aiSide) await playAiTurn()
      return { accepted: true, validation, snapshot }
    },
    async restart() {
      clearAnimationTimer()
      commit(createSnapshot(createInitialGameState(options.initialSprouts), humanSide))
      if (humanSide === 'white') await playAiTurn()
    },
    async retry() {
      assertActive(disposed)
      if (snapshot.phase !== 'recoverable-error') return
      commit({ ...snapshot, phase: 'opponent-turn', recoverable: false, errorMessage: '' })
      await playAiTurn()
    },
    dispose() {
      disposed = true
      clearAnimationTimer()
      listeners.clear()
    }
  }

  async function playAiTurn() {
    const resolved = resolveAIMoveDraft(snapshot.state, options)
    if (resolved.status === 'no-move') {
      const state = finishTurnOrDetectWinner(snapshot.state)
      commit({ ...snapshot, state, phase: resolvePhase(state, humanSide), errorMessage: '', recoverable: false, aiAnimation: createEmptyAnimation() })
      return
    }
    if (resolved.status === 'synthesis-failed') {
      commit({
        ...snapshot,
        phase: 'recoverable-error',
        errorMessage: 'AI 无法为当前可行动作生成代表性走法',
        recoverable: true,
        aiAnimation: createEmptyAnimation()
      })
      return
    }

    await animateAIMove(resolved.draft)
    if (disposed) return
    const state = applyAIMoveDraft(snapshot.state, resolved.draft)
    commit({ ...snapshot, state, phase: resolvePhase(state, humanSide), errorMessage: '', recoverable: false, aiAnimation: createEmptyAnimation() })
  }

  async function animateAIMove(draft: MoveDraft) {
    const baseAnimation = createAiAnimation(draft)
    commit({ ...snapshot, aiAnimation: baseAnimation })
    if (aiMoveDurationMs <= 0) {
      commit({ ...snapshot, aiAnimation: { ...baseAnimation, progress: 1 } })
      return
    }

    await new Promise<void>((resolve) => {
      const startTime = Date.now()
      const tick = () => {
        if (disposed) {
          resolve()
          return
        }
        const progress = easeOutProgress((Date.now() - startTime) / aiMoveDurationMs)
        commit({ ...snapshot, aiAnimation: { ...baseAnimation, progress } })
        if (progress >= 1) {
          clearAnimationTimer()
          resolve()
          return
        }
        animationTimer = setTimeout(tick, 20)
      }
      tick()
    })
  }

  function rejectDraft(reason: ValidationResult['reason'], message: string): SubmitDraftResult {
    const validation = failValidation(reason, message)
    commit({ ...snapshot, lastValidation: validation, errorMessage: message, aiAnimation: createEmptyAnimation() })
    return { accepted: false, validation, snapshot }
  }

  function commit(next: SessionSnapshot) {
    if (disposed) return
    const wasEnded = snapshot.state.status === 'ended'
    snapshot = cloneSnapshot(next)
    if (!wasEnded && snapshot.state.status === 'ended') recordGameEnd(snapshot.state)
    listeners.forEach((listener) => {
      listener(snapshot)
    })
  }

  function recordGameEnd(state: GameState) {
    const analysis = analyzeVectorState(state)
    recordSproutsDebug('game-ended', {
      mode: 'local-ai',
      state,
      winner: state.winner,
      availability: hasLegalMove(state),
      connectablePairs: enumerateConnectablePairs(state),
      nodeFaceIds: analysis.nodeFaceIds,
      liveNodes: state.nodes
        .filter((node) => remainingDegree(node) > 0)
        .map((node) => ({
          id: node.id,
          position: node.position,
          degree: node.degree,
          faces: analysis.nodeFaceIds[node.id] ?? []
        }))
    })
  }

  function clearAnimationTimer() {
    if (!animationTimer) return
    clearTimeout(animationTimer)
    animationTimer = null
  }
}

function createSnapshot(state: GameState, humanSide: PlayerSide): SessionSnapshot {
  return {
    mode: 'ai',
    phase: resolvePhase(state, humanSide),
    playerSide: humanSide,
    state,
    lastValidation: null,
    errorMessage: '',
    recoverable: false,
    aiAnimation: createEmptyAnimation()
  }
}

function createAiAnimation(draft: MoveDraft): SessionAiAnimation {
  return {
    active: true,
    polyline: draft.polyline.map((point) => ({ ...point })),
    sproutPoint: pointAtPathLocation(draft.polyline, draft.sprout),
    progress: 0
  }
}

function cloneSnapshot(snapshot: SessionSnapshot): SessionSnapshot {
  return {
    ...snapshot,
    aiAnimation: cloneAnimation(snapshot.aiAnimation)
  }
}

function resolvePhase(state: GameState, playerSide: PlayerSide): SessionPhase {
  if (state.status === 'ended') return 'ended'
  return state.currentTurn === playerSide ? 'player-turn' : 'opponent-turn'
}

function createEmptyAnimation(): SessionAiAnimation {
  return { active: false, polyline: [], sproutPoint: null, progress: 0 }
}

function cloneAnimation(animation: SessionAiAnimation): SessionAiAnimation {
  return {
    active: animation.active,
    polyline: animation.polyline.map((point) => ({ ...point })),
    sproutPoint: animation.sproutPoint ? { ...animation.sproutPoint } : null,
    progress: animation.progress
  }
}

function easeOutProgress(ratio: number) {
  if (ratio >= 1) return 1
  if (ratio <= 0) return 0
  return ratio < 0.2 ? ratio * ratio * 6.25 : 1 - Math.pow(-2 * ratio + 2, 2) / 2
}

function failValidation(reason: ValidationResult['reason'], message: string): ValidationResult {
  return { ok: false, reason, message }
}

function assertActive(disposed: boolean) {
  if (disposed) throw new Error('session disposed')
}
