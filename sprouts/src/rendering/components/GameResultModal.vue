<template>
  <view v-if="visible" class="mask">
    <view class="modal paper-panel">
      <text class="title">{{ winnerText }}</text>
      <text class="desc">下一方已经没有合法走法。</text>
      <view class="actions">
        <button class="ink-button" @click="$emit('restart')">再来一局</button>
        <button class="ink-button home" @click="$emit('home')">返回首页</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { SIDE_NAME } from '@/rendering/constants'
import type { PlayerSide } from '@/rules'

const props = defineProps<{ visible: boolean; winner: PlayerSide | null }>()
defineEmits<{ restart: []; home: [] }>()
const winnerText = computed(() => props.winner ? `${SIDE_NAME[props.winner]}获胜` : '游戏结束')
</script>

<style scoped lang="scss">
.mask {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(31, 41, 51, 0.38);
}

.modal {
  width: 620rpx;
  padding: 42rpx 34rpx;
  text-align: center;
}

.title {
  display: block;
  font-size: 44rpx;
  font-weight: 800;
}

.desc {
  display: block;
  margin: 18rpx 0 30rpx;
  color: #65727f;
}

.actions {
  display: flex;
  gap: 18rpx;
}

.home {
  border-color: #2f5d8c;
  color: #2f5d8c;
}
</style>
