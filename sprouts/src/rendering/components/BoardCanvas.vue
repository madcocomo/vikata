<template>
  <view class="board-wrap paper-panel">
    <view class="canvas-container">
      <canvas
        canvas-id="sprouts-board"
        id="sprouts-board"
        class="board-canvas"
        :style="canvasCSSStyle"
        :width="scene.width"
        :height="scene.height"
        @touchstart="handlePointerDown"
        @touchmove="handlePointerMove"
        @touchend="handlePointerUp"
        @touchcancel="clearDraft"
      />
    </view>
    <view class="board-toolbar">
      <text class="hint">从可用芽点拖线，松手后提交当前草稿。</text>
      <button class="ink-button redraw" @click="clearDraft">重画当前线</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { BOARD_HEIGHT, BOARD_WIDTH, ENDPOINT_CLEARANCE, NODE_RADIUS, type MoveDraft, type Point } from '@/rules'
import { computeCanvasBox, mapClientPointToBoard, mapElementPointToBoard } from '../input/boardMapping'
import { appendDraftPoint, createDraftForNodes, pickDraftNode } from '../input/draftController'
import type { BoardScene, BoardSceneNode } from '../scene/types'

const props = defineProps<{ scene: BoardScene; disabled?: boolean }>()
const emit = defineEmits<{ submit: [draft: MoveDraft]; error: [message: string]; 'draft-change': [draft: MoveDraft | null] }>()

const sampled = ref<Point[]>([])
const startNode = ref<BoardSceneNode | null>(null)
const drawing = ref(false)
const canvasCSSWidth = ref(340)
const canvasCSSHeight = ref(453)
const isH5 = typeof document !== 'undefined'

watch(() => props.scene, drawBoard, { deep: true })
watch(() => props.scene.moveNo, (moveNo, previous) => {
  if (moveNo !== previous) clearDraft()
})

const canvasCSSStyle = computed(() => `width:${canvasCSSWidth.value}px;height:${canvasCSSHeight.value}px;`)

onMounted(setupCanvas)
onUnmounted(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  if (isH5) window.removeEventListener('resize', scheduleResize)
  detachMouseListeners?.()
})

let resizeTimer: ReturnType<typeof setTimeout> | undefined
let detachMouseListeners: (() => void) | null = null

function setupCanvas() {
  if (!isH5) {
    const sys = uni.getSystemInfoSync()
    canvasCSSWidth.value = sys.windowWidth
    canvasCSSHeight.value = Math.floor(canvasCSSWidth.value * props.scene.height / props.scene.width)
    drawBoard()
    return
  }
  nextTick(() => {
    applyCanvasSize()
    bindH5MouseEvents()
    drawBoard()
  })
  window.addEventListener('resize', scheduleResize)
}

function bindH5MouseEvents() {
  detachMouseListeners?.()
  if (!window.matchMedia('(pointer: fine)').matches) return
  const element = document.getElementById('sprouts-board') as HTMLElement | null
  if (!element) return

  const onMouseDown = (event: MouseEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    beginDraftAt(toBoardPointFromClient(event))
  }
  const onMouseMove = (event: MouseEvent) => {
    if (!drawing.value) return
    event.preventDefault()
    extendDraftTo(toBoardPointFromClient(event))
  }
  const onMouseUp = (event: MouseEvent) => {
    if (!drawing.value) return
    event.preventDefault()
    finishDraftAt(toBoardPointFromClient(event))
  }

  element.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)

  detachMouseListeners = () => {
    element.removeEventListener('mousedown', onMouseDown)
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
  }
}

function scheduleResize() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    applyCanvasSize()
    bindH5MouseEvents()
  }, 60)
}

function applyCanvasSize() {
  if (!isH5) return
  const container = document.querySelector('.canvas-container') as HTMLElement | null
  if (!container) return
  const box = computeCanvasBox({
    containerWidth: container.clientWidth,
    boardWidth: props.scene.width,
    boardHeight: props.scene.height
  })
  if (box.width === canvasCSSWidth.value && box.height === canvasCSSHeight.value) return
  canvasCSSWidth.value = box.width
  canvasCSSHeight.value = box.height
  nextTick(drawBoard)
}

function beginDraftAt(point: Point) {
  if (props.disabled || drawing.value) return
  const node = pickDraftNode(props.scene.nodes, point)
  if (!node) {
    emit('error', '请选择可用芽点')
    return
  }
  startNode.value = node
  sampled.value = [{ ...node.position }]
  drawing.value = true
  drawBoard()
}

function extendDraftTo(point: Point) {
  if (!drawing.value) return
  sampled.value = appendDraftPoint(sampled.value, point)
  drawBoard()
}

function finishDraftAt(point: Point) {
  if (!drawing.value) return
  drawing.value = false
  const fromNode = startNode.value
  startNode.value = null
  if (!fromNode) {
    clearDraft()
    return
  }
  const endNode = pickDraftNode(props.scene.nodes, point)
  if (!endNode) {
    sampled.value = []
    emit('draft-change', null)
    drawBoard()
    emit('error', '终点需要落在可用芽点上')
    return
  }
  const draft = createDraftForNodes(fromNode, endNode, sampled.value)
  sampled.value = []
  emit('draft-change', draft)
  emit('submit', draft)
  nextTick(drawBoard)
}

function handlePointerDown(event: any) {
  event.preventDefault?.()
  beginDraftAt(toBoardPointFromTouch(event))
}

function handlePointerMove(event: any) {
  extendDraftTo(toBoardPointFromTouch(event))
}

function handlePointerUp(event: any) {
  event.preventDefault?.()
  finishDraftAt(toBoardPointFromTouch(event))
}

function clearDraft() {
  sampled.value = []
  startNode.value = null
  drawing.value = false
  emit('draft-change', null)
  drawBoard()
}

function toBoardPointFromTouch(event: any): Point {
  const touch = event.changedTouches?.[0] ?? event.touches?.[0]
  if (!touch?.x && touch?.x !== 0) return { x: 0, y: 0 }
  return mapElementPointToBoard(
    { x: touch.x, y: touch.y },
    { width: Math.max(1, canvasCSSWidth.value), height: Math.max(1, canvasCSSHeight.value) },
    { width: BOARD_WIDTH, height: BOARD_HEIGHT }
  )
}

function toBoardPointFromClient(event: MouseEvent): Point {
  const element = document.getElementById('sprouts-board') as HTMLElement | null
  const rect = element?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return mapClientPointToBoard(
    { x: event.clientX, y: event.clientY },
    { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    { width: BOARD_WIDTH, height: BOARD_HEIGHT }
  )
}

function drawBoard() {
  nextTick(() => {
    const ctx = uni.createCanvasContext('sprouts-board')
    drawPaper(ctx)
    props.scene.strokes.forEach((stroke) => drawPolyline(ctx, stroke.polyline, stroke.color, stroke.width))
    drawAnimation(ctx)
    if (sampled.value.length > 1) drawPolyline(ctx, sampled.value, '#b9533f', 4)
    props.scene.nodes.forEach((node) => drawEndpointClearance(ctx, node))
    props.scene.nodes.forEach((node) => drawNode(ctx, node))
    ctx.draw()
  })
}

function drawAnimation(ctx: UniCanvasContext) {
  const animation = props.scene.aiAnimation
  if (!animation?.active || animation.polyline.length < 2) return
  const endIndex = Math.max(1, Math.floor((animation.polyline.length - 1) * animation.progress))
  drawPolyline(ctx, animation.polyline.slice(0, endIndex + 1), '#e8923f', 5)
  if (animation.progress < 0.98 || !animation.sproutPoint) return
  const sprout = toRenderPoint(animation.sproutPoint)
  const radius = Math.max(8, scaleSize(NODE_RADIUS))
  ctx.setFillStyle('#f97316')
  ctx.setStrokeStyle('#1f2933')
  ctx.setLineWidth(Math.max(2, scaleSize(3)))
  ctx.beginPath()
  ctx.arc(sprout.x, sprout.y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.setFillStyle('#fff')
  ctx.setFontSize(Math.max(12, scaleSize(18)))
  ctx.fillText('1', sprout.x - scaleSize(4), sprout.y + scaleSize(7))
}

function drawPaper(ctx: UniCanvasContext) {
  ctx.setFillStyle('#fbf3df')
  ctx.fillRect(0, 0, renderWidth(), renderHeight())
}

function drawPolyline(ctx: UniCanvasContext, line: Point[], color: string, width: number) {
  if (line.length < 2) return
  ctx.setStrokeStyle(color)
  ctx.setLineWidth(Math.max(2, scaleSize(width)))
  ctx.setLineCap?.('round')
  ctx.setLineJoin?.('round')
  const first = toRenderPoint(line[0])
  ctx.beginPath()
  ctx.moveTo(first.x, first.y)
  line.slice(1).forEach((point) => {
    const next = toRenderPoint(point)
    ctx.lineTo(next.x, next.y)
  })
  ctx.stroke()
}

function drawEndpointClearance(ctx: UniCanvasContext, node: BoardSceneNode) {
  if (!node.showEndpointClearance) return
  const point = toRenderPoint(node.position)
  ctx.setFillStyle('rgba(223,207,173,0.25)')
  ctx.beginPath()
  ctx.arc(point.x, point.y, Math.max(10, scaleSize(ENDPOINT_CLEARANCE)), 0, Math.PI * 2)
  ctx.fill()
}

function drawNode(ctx: UniCanvasContext, node: BoardSceneNode) {
  const point = toRenderPoint(node.position)
  const radius = Math.max(8, scaleSize(NODE_RADIUS))
  ctx.setFillStyle(node.remainingDegree > 0 ? '#fffaf0' : '#dfcfad')
  ctx.setStrokeStyle('#1f2933')
  ctx.setLineWidth(Math.max(2, scaleSize(4)))
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.setFillStyle('#1f2933')
  ctx.setFontSize(Math.max(12, scaleSize(22)))
  ctx.fillText(String(node.remainingDegree), point.x - scaleSize(6), point.y + scaleSize(8))
}

function renderWidth() {
  return isH5 ? Math.max(1, canvasCSSWidth.value) : props.scene.width
}

function renderHeight() {
  return isH5 ? Math.max(1, canvasCSSHeight.value) : props.scene.height
}

function scaleX(value: number) {
  return isH5 ? value / props.scene.width * renderWidth() : value
}

function scaleY(value: number) {
  return isH5 ? value / props.scene.height * renderHeight() : value
}

function scaleSize(value: number) {
  return isH5 ? value / props.scene.width * renderWidth() : value
}

function toRenderPoint(point: Point): Point {
  return { x: scaleX(point.x), y: scaleY(point.y) }
}
</script>

<style scoped lang="scss">
.board-wrap {
  overflow-y: auto;
  padding: 16rpx;
}

.canvas-container {
  width: 100%;
  display: flex;
  justify-content: center;
}

.board-canvas {
  display: block;
  border-radius: 20rpx;
  flex-shrink: 0;
}

.board-toolbar {
  display: flex;
  gap: 16rpx;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 8rpx 4rpx;
}

.hint {
  flex: 1;
  color: #65727f;
  font-size: 24rpx;
}

.redraw {
  min-width: 190rpx;
  font-size: 24rpx;
}
</style>
