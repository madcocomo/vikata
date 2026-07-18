import { type MoveDraft, type PlayerSide, type ValidationResult } from '@/rules'
import type { GameSession, SessionAiAnimation, SessionPhase, SessionSnapshot, SubmitDraftResult } from '../contracts/session'
import type { RoomDocument } from '../contracts/online'
import { assertSupportedRoom, OnlineRoomClientError, type OnlineRoomClient } from './cloudRoomClient'

export interface CreateOnlineRoomSessionOptions {
  client: OnlineRoomClient
  room: RoomDocument
  playerSide: PlayerSide
}

export function createOnlineRoomSession(options: CreateOnlineRoomSessionOptions): GameSession {
  assertSupportedRoom(options.room)
  const listeners = new Set<(snapshot: SessionSnapshot) => void>()
  let room = options.room
  let disposed = false
  let stopWatching = options.client.watchRoom(room.roomId, (nextRoom) => {
    room = nextRoom
    commit(createSnapshot(room, options.playerSide))
  })
  let snapshot = createSnapshot(room, options.playerSide)

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async submitDraft(draft) {
      try {
        const result = await options.client.submitRoomMove(room.roomId, room.moveNo, draft)
        room = result.room
        commit(createSnapshot(room, options.playerSide))
        return { accepted: true, validation: { ok: true }, snapshot }
      } catch (cause) {
        const validation = toValidationResult(cause)
        commit({ ...snapshot, lastValidation: validation, errorMessage: validation.message ?? '在线走子失败' })
        return { accepted: false, validation, snapshot }
      }
    },
    async restart() {
      commit(createSnapshot(room, options.playerSide))
    },
    async retry() {
      commit(createSnapshot(room, options.playerSide))
    },
    dispose() {
      disposed = true
      stopWatching?.()
      stopWatching = () => {}
      listeners.clear()
    }
  }

  function commit(next: SessionSnapshot) {
    if (disposed) return
    snapshot = { ...next, aiAnimation: cloneAnimation(next.aiAnimation) }
    listeners.forEach((listener) => {
      listener(snapshot)
    })
  }
}

function createSnapshot(room: RoomDocument, playerSide: PlayerSide): SessionSnapshot {
  return {
    mode: 'online',
    phase: resolvePhase(room, playerSide),
    playerSide,
    state: room.gameState,
    lastValidation: null,
    errorMessage: '',
    recoverable: false,
    aiAnimation: emptyAnimation()
  }
}

function resolvePhase(room: RoomDocument, playerSide: PlayerSide): SessionPhase {
  if (room.gameState.status === 'ended') return 'ended'
  return room.gameState.currentTurn === playerSide ? 'player-turn' : 'opponent-turn'
}

function toValidationResult(cause: unknown): ValidationResult {
  if (cause instanceof OnlineRoomClientError) {
    return { ok: false, reason: 'INVALID_ENDPOINT', message: cause.message }
  }
  const message = cause instanceof Error ? cause.message : '在线走子失败'
  return { ok: false, reason: 'INVALID_ENDPOINT', message }
}

function emptyAnimation(): SessionAiAnimation {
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
