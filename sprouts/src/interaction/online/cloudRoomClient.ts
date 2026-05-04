import type { MoveDraft } from '@/rules'
import type { PlayerProfile, RoomDocument } from '../contracts/online'
import { initCloudBase } from './cloudInit'

export interface OnlineRoomClient {
  createRoom(profile: Omit<PlayerProfile, 'openid' | 'side'>): Promise<{ room: RoomDocument }>
  joinRoom(roomId: string, profile: Omit<PlayerProfile, 'openid' | 'side'>): Promise<{ room: RoomDocument }>
  startRoomGame(roomId: string): Promise<{ room: RoomDocument }>
  submitRoomMove(roomId: string, moveNo: number, draft: MoveDraft): Promise<{ room: RoomDocument }>
  watchRoom(roomId: string, onChange: (room: RoomDocument) => void): () => void
}

interface CloudResult<T> {
  ok: boolean
  room: T
  reason?: string
}

export class OnlineRoomClientError extends Error {
  constructor(message: string, readonly reason?: string) {
    super(message)
    this.name = 'OnlineRoomClientError'
  }
}

export function createCloudRoomClient(): OnlineRoomClient {
  return {
    createRoom,
    joinRoom,
    startRoomGame,
    submitRoomMove,
    watchRoom
  }
}

export async function createRoom(profile: Omit<PlayerProfile, 'openid' | 'side'>) {
  return callRoomFunction('createRoom', { profile })
}

export async function joinRoom(roomId: string, profile: Omit<PlayerProfile, 'openid' | 'side'>) {
  return callRoomFunction('joinRoom', { roomId, profile })
}

export async function startRoomGame(roomId: string) {
  return callRoomFunction('startGame', { roomId })
}

export async function submitRoomMove(roomId: string, moveNo: number, draft: MoveDraft) {
  return callRoomFunction('submitMove', { roomId, moveNo, draft })
}

export function watchRoom(roomId: string, onChange: (room: RoomDocument) => void): () => void {
  initCloudBase()
  const watcher = wx.cloud?.database().collection('rooms').doc(roomId).watch({
    onChange: (snapshot: { docs: RoomDocument[] }) => {
      const [room] = snapshot.docs
      if (room) onChange(room)
    },
    onError: (error: unknown) => console.error('room watch failed', error)
  })
  return () => watcher?.close?.()
}

async function callRoomFunction(name: string, data: unknown): Promise<{ room: RoomDocument }> {
  initCloudBase()
  const result = await callFunction<CloudResult<RoomDocument>>(name, data)
  if (!result.ok) throw new OnlineRoomClientError(result.reason ?? `${name} failed`, result.reason)
  return { room: result.room }
}

function callFunction<T>(name: string, data: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!wx.cloud) return reject(new Error('CloudBase 未初始化'))
    wx.cloud.callFunction<T>({ name, data, success: (res) => resolve(res.result), fail: reject })
  })
}
