<template>
  <view class="page-shell">
    <view class="status paper-panel">
      <PlayerBadge side="black" :name="blackName" :active="sessionStore.state.currentTurn === 'black'" />
      <PlayerBadge side="white" :name="whiteName" :active="sessionStore.state.currentTurn === 'white'" />
      <text class="turn-text">第 {{ sessionStore.state.moveNo + 1 }} 手 · {{ turnText }}</text>
      <text v-if="sessionStore.errorMessage || draftError" class="error">{{ sessionStore.errorMessage || draftError }}</text>
      <button v-if="draft && (sessionStore.errorMessage || draftError)" class="ink-button retry" @click="handleSubmit(draft)">重试提交当前线</button>
    </view>

    <BoardCanvas :scene="boardScene" :disabled="!canDraw" @submit="handleSubmit" @error="showDraftError" @draft-change="setDraft" />
    <DebugOverlay :enabled="debug" :message="sessionStore.lastValidation?.reason" />

    <GameResultModal :visible="sessionStore.state.status === 'ended'" :winner="sessionStore.state.winner" @restart="restart" @home="goHome" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useBoardDraft } from '@/app/composables/useBoardDraft'
import { useSessionStore } from '@/app/stores/session'
import { BoardCanvas, DebugOverlay, GameResultModal, PlayerBadge, buildBoardScene } from '@/rendering'
import type { MoveDraft } from '@/rules'

const sessionStore = useSessionStore()
const { draft, error: draftError, setDraft, showError: showDraftError, clearDraft, clearError } = useBoardDraft()
const debug = ref(false)

const blackName = computed(() => sessionStore.room?.players.black?.nickName ?? '玩家')
const whiteName = computed(() => sessionStore.snapshot?.mode === 'ai' ? 'AI' : sessionStore.room?.players.white?.nickName ?? '好友')
const turnText = computed(() => {
  if (sessionStore.aiMoving) return 'AI 思考中…'
  return sessionStore.state.currentTurn === 'black' ? '黑方行动' : '白方行动'
})
const canDraw = computed(() => sessionStore.state.status === 'playing' && sessionStore.snapshot?.phase === 'player-turn')
const boardScene = computed(() => buildBoardScene(sessionStore.state, {
  aiAnimation: sessionStore.aiAnimation
}))

onLoad((query) => {
  if (query?.mode === 'online') {
    if (!sessionStore.snapshot && sessionStore.room && sessionStore.roomPlayerSide) sessionStore.startOnlineRoomSession()
    return
  }
  sessionStore.startLocalAiGame('black')
})

async function handleSubmit(draft: MoveDraft) {
  clearError()
  try {
    const result = await sessionStore.submitDraft(draft)
    if (result.accepted) clearDraft()
  } catch (cause) {
    showDraftError(cause instanceof Error ? cause.message : '提交失败，请稍后重试')
  }
}

function restart() {
  if (sessionStore.snapshot?.mode === 'ai') void sessionStore.restart()
  else goHome()
}

function goHome() {
  sessionStore.clearAll()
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
