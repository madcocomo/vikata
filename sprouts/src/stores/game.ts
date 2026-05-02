import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { GameMode, GameState, MoveDraft, Point, ValidationResult } from '@/core/models'
import { createInitialGameState } from '@/core/initialState'
import { applyAIMoveDraft, createLocalGameSession, getAIMoveDraft, performAIMoveIfNeeded, resetGame, startAIGame, submitHumanMove, type LocalGameSession } from '@/services/localGameService'

export const useGameStore = defineStore('game', () => {
  const mode = ref<GameMode>('ai')
  const state = ref<GameState>(createInitialGameState())
  const session = ref<LocalGameSession>(createLocalGameSession('black'))
  const currentDraft = ref<MoveDraft | null>(null)
  const lastValidation = ref<ValidationResult | null>(null)
  const errorMessage = ref('')
  const isEnded = computed(() => state.value.status === 'ended')

  // AI animation state
  const animatingAIPolyline = ref<Point[]>([])
  const animatingAISprout = ref<Point | null>(null)
  const animatingAIProgress = ref(0)
  const aiMoving = ref(false)

  function startLocalAIGame() {
    mode.value = 'ai'
    session.value = startAIGame({ humanSide: 'black' })
    syncFromSession()
  }

  async function submitLocalDraft(draft: MoveDraft) {
    const result = submitHumanMove(session.value, draft)
    session.value = result.session
    lastValidation.value = result.validation
    if (!result.accepted) {
      errorMessage.value = result.validation.message ?? '这条线不合法'
      syncFromSession()
      return false
    }
    currentDraft.value = null
    errorMessage.value = ''
    syncFromSession()
    // AI turn animation + commit
    if (session.value.state.currentTurn === session.value.aiSide && session.value.state.status === 'playing') {
      const aiDraft = getAIMoveDraft(session.value.state)
      if (aiDraft) {
        await runAIMoveAnimation(aiDraft)
        session.value = applyAIMoveDraft(session.value, aiDraft)
      } else {
        session.value = performAIMoveIfNeeded(session.value).session
      }
      aiMoving.value = false
      animatingAIPolyline.value = []
      animatingAISprout.value = null
      animatingAIProgress.value = 0
      syncFromSession()
    }
    return true
  }

  function runAIMoveAnimation(draft: MoveDraft): Promise<void> {
    const pts = draft.polyline
    animatingAIPolyline.value = pts
    animatingAISprout.value = draft.sproutPoint
    animatingAIProgress.value = 0
    aiMoving.value = true
    return new Promise<void>((resolve) => {
      const startTime = Date.now()
      const duration = 600
      function tick() {
        const elapsed = Date.now() - startTime
        const t = elapsed / duration
        const p = t >= 1 ? 1 : t < 0.2 ? t * t * 6.25 : 1 - Math.pow(-2 * t + 2, 2) / 2
        animatingAIProgress.value = p
        if (t >= 1) { resolve(); return }
        setTimeout(tick, 20)
      }
      tick()
    })
  }

  function setOnlineState(next: GameState) {
    mode.value = 'online'
    state.value = next
  }

  function setDraft(draft: MoveDraft | null) {
    currentDraft.value = draft
  }

  function resetLocalGame() {
    session.value = resetGame(session.value)
    syncFromSession()
  }

  function syncFromSession() {
    state.value = session.value.state
    lastValidation.value = session.value.lastValidation ?? null
  }

  return { mode, state, session, currentDraft, lastValidation, errorMessage, isEnded, animatingAIPolyline, animatingAISprout, animatingAIProgress, aiMoving, startLocalAIGame, submitLocalDraft, setOnlineState, setDraft, resetLocalGame }
})
