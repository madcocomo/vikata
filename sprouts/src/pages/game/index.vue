<template>
  <view class="page-shell">
    <view class="status paper-panel">
      <PlayerBadge side="black" :name="blackName" :active="game.state.currentTurn === 'black'" />
      <PlayerBadge side="white" :name="whiteName" :active="game.state.currentTurn === 'white'" />
      <text class="turn-text">第 {{ game.state.moveNo + 1 }} 手 · {{ turnText }}</text>
      <text v-if="game.errorMessage || error" class="error">{{ game.errorMessage || error }}</text>
      <button v-if="game.currentDraft && error" class="ink-button retry" @click="handleSubmit(game.currentDraft)">重试提交当前线</button>
    </view>

    <BoardCanvas :state="game.state" :disabled="!canDraw" @submit="handleSubmit" @error="showError" @draft="game.setDraft" />
    <DebugOverlay :enabled="debug" :message="game.lastValidation?.reason" />

    <GameResultModal :visible="game.state.status === 'ended'" :winner="game.state.winner" @restart="restart" @home="goHome" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import BoardCanvas from '@/components/BoardCanvas.vue'
import DebugOverlay from '@/components/DebugOverlay.vue'
import GameResultModal from '@/components/GameResultModal.vue'
import PlayerBadge from '@/components/PlayerBadge.vue'
import type { MoveDraft } from '@/core/models'
import { useGameStore } from '@/stores/game'
import { useRoomStore } from '@/stores/room'

const game = useGameStore()
const room = useRoomStore()
const error = ref('')
const debug = ref(false)

const blackName = computed(() => room.room?.players.black?.nickName ?? '玩家')
const whiteName = computed(() => game.mode === 'ai' ? 'AI' : room.room?.players.white?.nickName ?? '好友')
const turnText = computed(() => {
  if (game.aiMoving) return 'AI 思考中…'
  return game.state.currentTurn === 'black' ? '黑方行动' : '白方行动'
})
const canDraw = computed(() => {
  if (game.state.status !== 'playing') return false
  if (game.mode === 'ai') return game.state.currentTurn === game.session.humanSide
  return room.room?.gameState.currentTurn === game.state.currentTurn
})

onLoad((query) => {
  if (query?.mode === 'online' && room.room) game.setOnlineState(room.room.gameState)
  if (query?.mode !== 'online') game.startLocalAIGame()
})

async function handleSubmit(draft: MoveDraft) {
  error.value = ''
  try {
    if (game.mode === 'online') await room.submitMove(draft)
    else await game.submitLocalDraft(draft)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '提交失败，请稍后重试'
  }
}

function showError(message: string) {
  error.value = message
}

function restart() {
  if (game.mode === 'ai') game.resetLocalGame()
  else goHome()
}

function goHome() {
  uni.reLaunch({ url: '/pages/home/index' })
}
</script>

<style scoped lang="scss">
.page-shell {
  min-height: 100vh;
  padding: 24rpx 0 40rpx;
  box-sizing: border-box;
  overflow-y: auto;
}

.status {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin: 0 24rpx 24rpx;
  padding: 22rpx;
}

.turn-text {
  font-weight: 700;
}

.error {
  color: #b9533f;
  font-size: 26rpx;
}

.retry {
  font-size: 24rpx;
}
</style>
