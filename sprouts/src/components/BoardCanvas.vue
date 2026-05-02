<template>
  <view class="board-wrap paper-panel">
    <view class="canvas-container">
      <canvas
        canvas-id="sprouts-board"
        id="sprouts-board"
        class="board-canvas"
        :style="canvasCSSStyle"
        :width="BOARD_WIDTH"
        :height="BOARD_HEIGHT"
        @touchstart="handlePointerDown"
        @touchmove="handlePointerMove"
        @touchend="handlePointerUp"
        @touchcancel="clearDraft"
      />
    </view>
    <view class="board-toolbar">
      <text class="hint">从可用芽点拖线，松手后自动提交合法线。</text>
      <button class="ink-button redraw" @click="clearDraft">重画当前线</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { BOARD_HEIGHT, BOARD_WIDTH, ENDPOINT_CLEARANCE, HIT_RADIUS, NODE_RADIUS, SIMPLIFY_TOLERANCE } from '@/core/constants'
import { distance } from '@/core/geometry/math'
import { pointAtPolylineRatio, simplifyPolyline } from '@/core/geometry/polyline'
import type { GameNode, GameState, MoveDraft, Point } from '@/core/models'
import { remainingDegree } from '@/core/rules/degree'
import { validateMoveDraft } from '@/core/rules/validation'
import { useGameStore } from '@/stores/game'
import { computeCanvasBox, mapClientPointToBoard, mapElementPointToBoard } from '@/utils/boardCanvas'

const props = defineProps<{ state: GameState; disabled?: boolean }>()
const emit = defineEmits<{ submit: [draft: MoveDraft]; error: [message: string]; draft: [draft: MoveDraft | null] }>()

const game = useGameStore()
const sampled = ref<Point[]>([])
const startNode = ref<GameNode | null>(null)
const drawing = ref(false)
const canvasCSSWidth = ref(340)
const canvasCSSHeight = ref(453)
const isH5 = typeof document !== 'undefined'

// AI anim redraw + state changes
watch(() => game.animatingAIProgress, drawBoard)
watch(() => props.state, drawBoard, { deep: true })
watch(() => props.state.moveNo, (moveNo, previous) => { if (moveNo !== previous) clearDraft() })

const canvasCSSStyle = computed(() => `width:${canvasCSSWidth.value}px;height:${canvasCSSHeight.value}px;`)

onMounted(setupCanvas)
onUnmounted(() => {
  if (resizeTimer) clearTimeout(resizeTimer)
  if (isH5) window.removeEventListener('resize', scheduleResize)
  detachMouseListeners?.()
})

// ── Canvas sizing & H5 mouse support ──
let resizeTimer: ReturnType<typeof setTimeout> | undefined
let detachMouseListeners: (() => void) | null = null

function setupCanvas() {
  if (!isH5) {
    const sys = uni.getSystemInfoSync()
    canvasCSSWidth.value = sys.windowWidth
    canvasCSSHeight.value = Math.floor(canvasCSSWidth.value * BOARD_HEIGHT / BOARD_WIDTH)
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
  const el = document.getElementById('sprouts-board') as HTMLElement | null
  if (!el) return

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

  el.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)

  detachMouseListeners = () => {
    el.removeEventListener('mousedown', onMouseDown)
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
    boardWidth: BOARD_WIDTH,
    boardHeight: BOARD_HEIGHT
  })
  if (box.width === canvasCSSWidth.value && box.height === canvasCSSHeight.value) return
  canvasCSSWidth.value = box.width
  canvasCSSHeight.value = box.height
  nextTick(drawBoard)
}

function toBoardPointFromTouch(event: any): Point {
  const t = event.changedTouches?.[0] ?? event.touches?.[0]
  if (!t?.x && t?.x !== 0) return { x: 0, y: 0 }
  return mapElementPointToBoard(
    { x: t.x, y: t.y },
    { width: Math.max(1, canvasCSSWidth.value), height: Math.max(1, canvasCSSHeight.value) },
    { width: BOARD_WIDTH, height: BOARD_HEIGHT }
  )
}

function toBoardPointFromClient(event: MouseEvent): Point {
  const el = document.getElementById('sprouts-board') as HTMLElement | null
  const rect = el?.getBoundingClientRect()
  if (!rect) return { x: 0, y: 0 }
  return mapClientPointToBoard(
    { x: event.clientX, y: event.clientY },
    { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    { width: BOARD_WIDTH, height: BOARD_HEIGHT }
  )
}

function beginDraftAt(point: Point) {
  if (props.disabled || drawing.value) return
  const node = findHitNode(point)
  if (!node) return emit('error', '请选择可用芽点')
  startNode.value = node
  sampled.value = [node.position]
  drawing.value = true
  drawBoard()
}

function extendDraftTo(point: Point) {
  if (!drawing.value) return
  const last = sampled.value[sampled.value.length - 1]
  if (last && distance(last, point) < 4) return
  sampled.value.push(point)
  drawBoard()
}

function finishDraftAt(point: Point) {
  if (!drawing.value) return
  drawing.value = false
  const fromNode = startNode.value
  if (!fromNode) return clearDraft()
  const pts = [...sampled.value]
  startNode.value = null
  sampled.value = []
  const endNode = findHitNode(point)
  if (!endNode) {
    emit('draft', null)
    drawBoard()
    return emit('error', '终点需要落在可用芽点上')
  }
  const draft = createDraftForNodes(fromNode, endNode, pts)
  const validation = validateMoveDraft(props.state, draft)
  emit('draft', draft)
  if (!validation.ok) {
    drawBoard()
    return emit('error', validation.message ?? '这条线不合法')
  }
  emit('submit', draft)
  nextTick(drawBoard)
}

function handlePointerDown(event: any) {
  if (event.preventDefault) event.preventDefault()
  beginDraftAt(toBoardPointFromTouch(event))
}

function handlePointerMove(event: any) {
  extendDraftTo(toBoardPointFromTouch(event))
}

function handlePointerUp(event: any) {
  if (event.preventDefault) event.preventDefault()
  finishDraftAt(toBoardPointFromTouch(event))
}

function clearDraft() {
  sampled.value = []
  startNode.value = null
  emit('draft', null)
  drawBoard()
}

function drawBoard() {
  nextTick(() => {
    const ctx = uni.createCanvasContext('sprouts-board')
    drawPaper(ctx)
    // Existing strokes
    props.state.strokes.forEach((stroke) => drawPolyline(ctx, stroke.polyline, '#1f2933', 5))
    // AI animating line
    if (game.aiMoving && game.animatingAIPolyline.length > 1) {
      const endIdx = Math.max(1, Math.floor((game.animatingAIPolyline.length - 1) * game.animatingAIProgress))
      const visiblePts = game.animatingAIPolyline.slice(0, endIdx + 1)
      drawPolyline(ctx, visiblePts, '#e8923f', 5)
    }
    // AI animating sprout node
    if (game.aiMoving && game.animatingAIProgress >= 0.98 && game.animatingAISprout) {
      const sp = toRenderPoint(game.animatingAISprout)
      const radius = Math.max(8, scaleSize(NODE_RADIUS))
      ctx.setFillStyle('#f97316')
      ctx.setStrokeStyle('#1f2933')
      ctx.setLineWidth(Math.max(2, scaleSize(3)))
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.setFillStyle('#fff')
      ctx.setFontSize(Math.max(12, scaleSize(18)))
      ctx.fillText('1', sp.x - scaleSize(4), sp.y + scaleSize(7))
    }
    // Human draft polyline
    if (sampled.value.length > 1) drawPolyline(ctx, sampled.value, '#b9533f', 4)
    // Endpoint safe zones (subtle circles)
    props.state.nodes.forEach((node) => drawEndpointClearance(ctx, node))
    // Nodes on top
    props.state.nodes.forEach((node) => drawNode(ctx, node))
    ctx.draw()
  })
}

function createDraftForNodes(fromNode: GameNode, endNode: GameNode, raw: Point[]): MoveDraft {
  raw[0] = fromNode.position
  raw[raw.length - 1] = endNode.position
  const polyline = simplifyPolyline(raw, SIMPLIFY_TOLERANCE)
  return { fromNodeId: fromNode.id, toNodeId: endNode.id, polyline, sproutPoint: pointAtPolylineRatio(polyline, 0.5) }
}

function createDraft(endNode: GameNode): MoveDraft {
  const raw = [...sampled.value, endNode.position]
  raw[0] = startNode.value!.position
  const polyline = simplifyPolyline(raw, SIMPLIFY_TOLERANCE)
  return { fromNodeId: startNode.value!.id, toNodeId: endNode.id, polyline, sproutPoint: pointAtPolylineRatio(polyline, 0.5) }
}

function findHitNode(point: Point): GameNode | null {
  return props.state.nodes.find((node) => remainingDegree(node) > 0 && distance(node.position, point) <= HIT_RADIUS) ?? null
}

function renderWidth() {
  return isH5 ? Math.max(1, canvasCSSWidth.value) : BOARD_WIDTH
}

function renderHeight() {
  return isH5 ? Math.max(1, canvasCSSHeight.value) : BOARD_HEIGHT
}

function scaleX(value: number) {
  return isH5 ? value / BOARD_WIDTH * renderWidth() : value
}

function scaleY(value: number) {
  return isH5 ? value / BOARD_HEIGHT * renderHeight() : value
}

function scaleSize(value: number) {
  return isH5 ? value / BOARD_WIDTH * renderWidth() : value
}

function toRenderPoint(point: Point): Point {
  return { x: scaleX(point.x), y: scaleY(point.y) }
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
    const p = toRenderPoint(point)
    ctx.lineTo(p.x, p.y)
  })
  ctx.stroke()
}

function drawEndpointClearance(ctx: UniCanvasContext, node: GameNode) {
  if (node.degree === 0) return
  const p = toRenderPoint(node.position)
  ctx.setFillStyle('rgba(223,207,173,0.25)')
  ctx.beginPath()
  ctx.arc(p.x, p.y, Math.max(10, scaleSize(ENDPOINT_CLEARANCE)), 0, Math.PI * 2)
  ctx.fill()
}

function drawNode(ctx: UniCanvasContext, node: GameNode) {
  const p = toRenderPoint(node.position)
  const radius = Math.max(8, scaleSize(NODE_RADIUS))
  ctx.setFillStyle(remainingDegree(node) > 0 ? '#fffaf0' : '#dfcfad')
  ctx.setStrokeStyle('#1f2933')
  ctx.setLineWidth(Math.max(2, scaleSize(4)))
  ctx.beginPath()
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.setFillStyle('#1f2933')
  ctx.setFontSize(Math.max(12, scaleSize(22)))
  ctx.fillText(String(3 - node.degree), p.x - scaleSize(6), p.y + scaleSize(8))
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
