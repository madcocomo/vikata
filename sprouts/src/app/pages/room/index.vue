<template>
  <view class="page-shell">
    <view class="paper-panel room-card">
      <text class="title">好友房间</text>
      <text class="room-code">{{ currentRoomId || '等待房间码' }}</text>
      <text class="muted-text">{{ statusText }}</text>

      <view v-if="sessionStore.room" class="players">
        <PlayerBadge side="black" :name="sessionStore.room.players.black?.nickName" :active="sessionStore.room.currentTurn === 'black'" />
        <PlayerBadge side="white" :name="sessionStore.room.players.white?.nickName || '等待好友加入'" :active="sessionStore.room.currentTurn === 'white'" />
      </view>

      <button v-if="!sessionStore.room && currentRoomId" class="ink-button" @click="joinCurrentRoom">授权并加入房间</button>
      <button v-if="sessionStore.room" class="ink-button" @click="startOrEnterGame">{{ primaryAction }}</button>
      <button class="ink-button secondary" :disabled="!sessionStore.room" open-type="share">分享给好友</button>
      <button class="ink-button ghost" @click="goHome">返回首页</button>
      <text v-if="error" class="error">{{ error }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import { PlayerBadge } from '@/rendering'
import { createCloudRoomClient, createRoomSharePath, requestWechatProfile } from '@/interaction'
import { usePlayerStore } from '@/app/stores/player'
import { useSessionStore } from '@/app/stores/session'

const roomClient = createCloudRoomClient()
const playerStore = usePlayerStore()
const sessionStore = useSessionStore()
const currentRoomId = ref('')
const error = ref('')
let stopWatch: (() => void) | null = null

const statusText = computed(() => {
  if (!sessionStore.room) return '请从首页创建或加入房间。'
  if (sessionStore.room.status === 'waiting') return '等待双方进入后开始。'
  if (sessionStore.room.status === 'playing') return '对局进行中，可进入棋局。'
  return '对局已结束。'
})
const primaryAction = computed(() => sessionStore.room?.status === 'playing' ? '进入游戏' : '开始游戏')

onLoad((query) => {
  currentRoomId.value = String(query?.roomId ?? sessionStore.room?.roomId ?? '')
  if (currentRoomId.value) startWatching(currentRoomId.value)
})

onUnmounted(() => {
  stopWatching()
})

onShareAppMessage(() => ({
  title: '来和我下一局 Sprouts',
  path: createRoomSharePath(sessionStore.room?.roomId ?? currentRoomId.value)
}))

async function joinCurrentRoom() {
  try {
    const profile = await ensureProfile()
    const result = await roomClient.joinRoom(currentRoomId.value, profile)
    sessionStore.setRoomContext(result.room, 'white')
    startWatching(result.room.roomId)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '加入房间失败'
  }
}

async function startOrEnterGame() {
  try {
    if (!sessionStore.room) return
    if (sessionStore.room.status !== 'playing') {
      const result = await roomClient.startRoomGame(sessionStore.room.roomId)
      sessionStore.setRoomContext(result.room, sessionStore.roomPlayerSide)
    }
    sessionStore.startOnlineRoomSession()
    uni.navigateTo({ url: '/pages/game/index?mode=online' })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '开始游戏失败'
  }
}

function startWatching(roomId: string) {
  stopWatching()
  stopWatch = roomClient.watchRoom(roomId, (room) => {
    sessionStore.setRoomContext(room, sessionStore.roomPlayerSide)
  })
}

function stopWatching() {
  stopWatch?.()
  stopWatch = null
}

async function ensureProfile() {
  if (playerStore.profile) return playerStore.profile
  const profile = await requestWechatProfile()
  playerStore.setProfile(profile)
  return profile
}

function goHome() {
  sessionStore.clearAll()
  uni.reLaunch({ url: '/pages/home/index' })
}
</script>

<style scoped lang="scss">
.page-shell {
  min-height: 100vh;
  padding: 40rpx 32rpx;
  box-sizing: border-box;
}

.room-card {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  padding: 34rpx;
}

.title {
  font-size: 38rpx;
  font-weight: 800;
}

.room-code {
  padding: 20rpx;
  border: 2rpx dashed #1f2933;
  border-radius: 18rpx;
  text-align: center;
  font-size: 44rpx;
  font-weight: 800;
  letter-spacing: 8rpx;
}

.players {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.secondary {
  border-color: #2f5d8c;
  color: #2f5d8c;
}

.ghost {
  border-color: #dfcfad;
}

.error {
  color: #b9533f;
}
</style>
