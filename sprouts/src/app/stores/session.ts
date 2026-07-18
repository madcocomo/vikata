import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { createCloudRoomClient, createLocalAiSession, createOnlineRoomSession, type GameSession, type RoomDocument, type SessionAiAnimation, type SessionSnapshot } from '@/interaction'
import { createInitialGameState, type MoveDraft, type PlayerSide } from '@/rules'

const onlineRoomClient = createCloudRoomClient()
const emptyState = createInitialGameState()

export const useSessionStore = defineStore('app-session', () => {
  const activeSession = ref<GameSession | null>(null)
  const snapshot = ref<SessionSnapshot | null>(null)
  const room = ref<RoomDocument | null>(null)
  const roomPlayerSide = ref<PlayerSide | null>(null)
  let stopSync: (() => void) | null = null

  const state = computed(() => snapshot.value?.state ?? room.value?.gameState ?? emptyState)
  const lastValidation = computed(() => snapshot.value?.lastValidation ?? null)
  const errorMessage = computed(() => snapshot.value?.errorMessage ?? '')
  const aiAnimation = computed<SessionAiAnimation>(() => snapshot.value?.aiAnimation ?? emptyAnimation())
  const aiMoving = computed(() => aiAnimation.value.active)
  const recoverable = computed(() => snapshot.value?.recoverable ?? false)

  function startLocalAiGame(humanSide: PlayerSide = 'black', initialSprouts?: number) {
    room.value = null
    roomPlayerSide.value = null
    bindSession(createLocalAiSession({ humanSide, initialSprouts }))
  }

  function startOnlineRoomSession() {
    if (!room.value || !roomPlayerSide.value) throw new Error('房间上下文不完整')
    bindSession(createOnlineRoomSession({ client: onlineRoomClient, room: room.value, playerSide: roomPlayerSide.value }))
  }

  async function submitDraft(draft: MoveDraft) {
    if (!activeSession.value) throw new Error('没有活动对局')
    return activeSession.value.submitDraft(draft)
  }

  async function restart() {
    await activeSession.value?.restart()
  }

  async function retry() {
    await activeSession.value?.retry()
  }

  function setRoomContext(nextRoom: RoomDocument | null, playerSide: PlayerSide | null = roomPlayerSide.value) {
    room.value = nextRoom
    roomPlayerSide.value = playerSide
  }

  function clearSession() {
    stopSync?.()
    stopSync = null
    activeSession.value?.dispose()
    activeSession.value = null
    snapshot.value = null
  }

  function clearAll() {
    clearSession()
    room.value = null
    roomPlayerSide.value = null
  }

  function bindSession(nextSession: GameSession) {
    clearSession()
    activeSession.value = nextSession
    stopSync = nextSession.subscribe(syncFromSnapshot)
    syncFromSnapshot(nextSession.getSnapshot())
  }

  function syncFromSnapshot(next: SessionSnapshot) {
    snapshot.value = next
    if (next.mode === 'online' && room.value) {
      room.value = {
        ...room.value,
        status: next.state.status,
        currentTurn: next.state.currentTurn,
        moveNo: next.state.moveNo,
        gameState: next.state,
        winner: next.state.winner
      }
    }
  }

  return {
    activeSession,
    snapshot,
    room,
    roomPlayerSide,
    state,
    lastValidation,
    errorMessage,
    aiAnimation,
    aiMoving,
    recoverable,
    startLocalAiGame,
    startOnlineRoomSession,
    submitDraft,
    restart,
    retry,
    setRoomContext,
    clearSession,
    clearAll
  }
})

function emptyAnimation(): SessionAiAnimation {
  return { active: false, polyline: [], sproutPoint: null, progress: 0 }
}
