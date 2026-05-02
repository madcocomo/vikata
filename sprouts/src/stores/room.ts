import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { MoveDraft, RoomDocument } from '@/core/models'
import { createRoom, joinRoom, startRoomGame, submitRoomMove, watchRoom } from '@/services/cloudRoomService'
import { useGameStore } from './game'

export const useRoomStore = defineStore('room', () => {
  const room = ref<RoomDocument | null>(null)
  const connectionStatus = ref<'idle' | 'connecting' | 'watching' | 'error'>('idle')
  let stopWatch: (() => void) | null = null

  async function create(profile: { nickName: string; avatarUrl: string }) {
    connectionStatus.value = 'connecting'
    const result = await createRoom(profile)
    room.value = result.room
    watch(result.room.roomId)
    return result.room
  }

  async function join(roomId: string, profile: { nickName: string; avatarUrl: string }) {
    connectionStatus.value = 'connecting'
    const result = await joinRoom(roomId, profile)
    room.value = result.room
    watch(roomId)
    return result.room
  }

  async function start() {
    if (!room.value) return null
    const result = await startRoomGame(room.value.roomId)
    room.value = result.room
    useGameStore().setOnlineState(result.room.gameState)
    return result.room
  }

  async function submitMove(draft: MoveDraft) {
    if (!room.value) throw new Error('room missing')
    const result = await submitRoomMove(room.value.roomId, room.value.moveNo, draft)
    room.value = result.room
    useGameStore().setOnlineState(result.room.gameState)
    return result
  }

  function watch(roomId: string) {
    stopWatch?.()
    stopWatch = watchRoom(roomId, (next) => {
      room.value = next
      useGameStore().setOnlineState(next.gameState)
    })
    connectionStatus.value = 'watching'
  }

  function clear() {
    stopWatch?.()
    stopWatch = null
    room.value = null
    connectionStatus.value = 'idle'
  }

  return { room, connectionStatus, create, join, start, submitMove, watch, clear }
})
