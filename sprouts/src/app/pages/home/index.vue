<template>
  <view class="home page-shell">
    <view class="hero paper-panel">
      <text class="title">Sprouts 芽点游戏</text>
      <text class="subtitle">纸笔手绘 · 好友对战 · 人机练习</text>
    </view>

    <view class="actions paper-panel">
      <button class="ink-button" :loading="loading" @click="goCreateRoom">好友对战</button>
      <view class="join-row">
        <input v-model="roomId" class="room-input" placeholder="输入房间码" />
        <button class="ink-button compact" :loading="loading" @click="goJoinRoom">加入房间</button>
      </view>
      <view class="ai-options">
        <view class="option-row">
          <text class="option-label">初始芽点</text>
          <view class="stepper">
            <button class="step-btn" :disabled="sprouts <= MIN_SPROUTS" @click="decreaseSprouts">−</button>
            <text class="step-value">{{ sprouts }}</text>
            <button class="step-btn" :disabled="sprouts >= MAX_SPROUTS" @click="increaseSprouts">+</button>
          </view>
        </view>
        <view class="option-row">
          <text class="option-label">先后手</text>
          <view class="seg">
            <text class="seg-item" :class="{ active: firstMove === 'me' }" @click="firstMove = 'me'">我先手</text>
            <text class="seg-item" :class="{ active: firstMove === 'ai' }" @click="firstMove = 'ai'">AI 先手</text>
          </view>
        </view>
      </view>
      <button class="ink-button secondary" @click="startAI">人机对战</button>
      <text v-if="error" class="error">{{ error }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { createCloudRoomClient, requestWechatProfile } from '@/interaction'
import { DEFAULT_SPROUTS, MAX_SPROUTS, MIN_SPROUTS } from '@/app/composables/aiGameQuery'
import { usePlayerStore } from '@/app/stores/player'
import { useSessionStore } from '@/app/stores/session'

const roomClient = createCloudRoomClient()
const roomId = ref('')
const loading = ref(false)
const error = ref('')
const sprouts = ref(DEFAULT_SPROUTS)
const firstMove = ref<'me' | 'ai'>('me')
const playerStore = usePlayerStore()
const sessionStore = useSessionStore()

async function goCreateRoom() {
  await runOnlineAction(async () => {
    const profile = await ensureProfile()
    const result = await roomClient.createRoom(profile)
    sessionStore.setRoomContext(result.room, 'black')
    uni.navigateTo({ url: `/pages/room/index?roomId=${encodeURIComponent(result.room.roomId)}` })
  })
}

async function goJoinRoom() {
  const code = roomId.value.trim()
  if (!code) return uni.showToast({ title: '请输入房间码', icon: 'none' })
  await runOnlineAction(async () => {
    const profile = await ensureProfile()
    const result = await roomClient.joinRoom(code, profile)
    sessionStore.setRoomContext(result.room, 'white')
    uni.navigateTo({ url: `/pages/room/index?roomId=${encodeURIComponent(result.room.roomId)}` })
  })
}

function decreaseSprouts() {
  sprouts.value = Math.max(MIN_SPROUTS, sprouts.value - 1)
}

function increaseSprouts() {
  sprouts.value = Math.min(MAX_SPROUTS, sprouts.value + 1)
}

function startAI() {
  const side = firstMove.value === 'me' ? 'black' : 'white'
  uni.navigateTo({ url: `/pages/game/index?mode=ai&side=${side}&sprouts=${sprouts.value}` })
}

async function ensureProfile() {
  if (playerStore.profile) return playerStore.profile
  const profile = await requestWechatProfile()
  playerStore.setProfile(profile)
  return profile
}

async function runOnlineAction(action: () => Promise<void>) {
  loading.value = true
  error.value = ''
  try {
    await action()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '在线房间操作失败，请检查 CloudBase 配置'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.page-shell {
  min-height: 100vh;
  padding: 56rpx 32rpx;
  box-sizing: border-box;
}

.hero {
  display: flex;
  flex-direction: column;
  gap: 18rpx;
  padding: 42rpx 34rpx;
}

.title {
  font-size: 48rpx;
  font-weight: 800;
}

.subtitle {
  color: #65727f;
  font-size: 28rpx;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 26rpx;
  margin-top: 34rpx;
  padding: 34rpx;
}

.join-row {
  display: flex;
  gap: 18rpx;
  align-items: center;
}

.room-input {
  flex: 1;
  min-width: 0;
  height: 76rpx;
  padding: 0 24rpx;
  border: 2rpx solid #dfcfad;
  border-radius: 18rpx;
  background: #fffaf0;
}

.compact {
  min-width: 180rpx;
}

.secondary {
  border-color: #2f5d8c;
  color: #2f5d8c;
}

.ai-options {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  padding: 22rpx 24rpx;
  border: 2rpx dashed #dfcfad;
  border-radius: 18rpx;
}

.option-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.option-label {
  color: #65727f;
  font-size: 26rpx;
}

.stepper {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.step-btn {
  width: 56rpx;
  height: 56rpx;
  padding: 0;
  border: 2rpx solid #dfcfad;
  border-radius: 50%;
  background: #fffaf0;
  color: #1f2933;
  font-size: 32rpx;
  line-height: 52rpx;
  text-align: center;
}

.step-btn[disabled] {
  color: #c4b594;
}

.step-btn::after {
  border: none;
}

.step-value {
  min-width: 48rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: 700;
}

.seg {
  display: flex;
  border: 2rpx solid #dfcfad;
  border-radius: 18rpx;
  overflow: hidden;
}

.seg-item {
  padding: 12rpx 28rpx;
  font-size: 26rpx;
  color: #65727f;
  background: #fffaf0;
}

.seg-item.active {
  background: #1f2933;
  color: #fffaf0;
}

.error {
  color: #b9533f;
  font-size: 24rpx;
}
</style>
