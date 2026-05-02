<template>
  <view class="page-shell">
    <view class="paper-panel room-card">
      <text class="title">好友房间</text>
      <text class="room-code">{{ currentRoomId || '等待房间码' }}</text>
      <text class="muted-text">{{ statusText }}</text>

      <view v-if="roomStore.room" class="players">
        <PlayerBadge side="black" :name="roomStore.room.players.black?.nickName" :active="roomStore.room.currentTurn === 'black'" />
        <PlayerBadge side="white" :name="roomStore.room.players.white?.nickName || '等待好友加入'" :active="roomStore.room.currentTurn === 'white'" />
      </view>

      <button v-if="!roomStore.room && currentRoomId" class="ink-button" @click="joinCurrentRoom">授权并加入房间</button>
      <button class="ink-button" :disabled="!roomStore.room" @click="startGame">开始游戏</button>
      <button class="ink-button secondary" :disabled="!roomStore.room" open-type="share">分享给好友</button>
      <button class="ink-button ghost" @click="goHome">返回首页</button>
      <text v-if="error" class="error">{{ error }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app'
import PlayerBadge from '@/components/PlayerBadge.vue'
import { requestWechatProfile } from '@/services/authService'
import { createRoomSharePath } from '@/services/shareService'
import { useRoomStore } from '@/stores/room'

const roomStore = useRoomStore()
const currentRoomId = ref('')
const error = ref('')
const statusText = computed(() => {
  if (!roomStore.room) return '请从首页创建或加入房间。'
  if (roomStore.room.status === 'waiting') return '等待双方进入后开始。'
  if (roomStore.room.status === 'playing') return '对局进行中。'
  return '对局已结束。'
})

onLoad((query) => {
  currentRoomId.value = String(query?.roomId ?? '')
})

onShareAppMessage(() => ({
  title: '来和我下一局 Sprouts',
  path: createRoomSharePath(roomStore.room?.roomId ?? currentRoomId.value)
}))

async function joinCurrentRoom() {
  try {
    const profile = await requestWechatProfile()
    await roomStore.join(currentRoomId.value, profile)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '加入房间失败'
  }
}

async function startGame() {
  try {
    await roomStore.start()
    uni.navigateTo({ url: '/pages/game/index?mode=online' })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '开始游戏失败'
  }
}

function goHome() {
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
