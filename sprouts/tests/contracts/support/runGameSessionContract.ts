import { expect } from 'vitest'

interface SnapshotLike {
  state: { moveNo: number }
}

interface SessionLike {
  getSnapshot(): SnapshotLike
  subscribe(listener: (snapshot: SnapshotLike) => void): () => void
  submitDraft(draft: unknown): Promise<{ accepted: boolean; validation: { ok: boolean } }>
  restart(): void | Promise<void>
  retry(): void | Promise<void>
  dispose(): void
}

interface RunGameSessionContractOptions {
  assertRestart?: (beforeRestart: SnapshotLike, afterRestart: SnapshotLike) => void
}

export async function runGameSessionContract(
  createSession: () => SessionLike,
  createDraft: (state: { nodes: Array<{ id: string; position: { x: number; y: number } }> }) => unknown,
  options: RunGameSessionContractOptions = {}
) {
  const session = createSession()
  const initial = session.getSnapshot()
  expect(session.retry).toBeTypeOf('function')
  expect(initial.state.moveNo).toBe(0)

  const seenMoveNos: number[] = []
  const unsubscribe = session.subscribe((snapshot) => {
    seenMoveNos.push(snapshot.state.moveNo)
  })

  const draft = createDraft(session.getSnapshot().state as any)
  const result = await session.submitDraft(draft)

  expect(result.accepted).toBe(true)
  expect(result.validation.ok).toBe(true)
  expect(session.getSnapshot().state.moveNo).toBeGreaterThan(0)
  expect(seenMoveNos.some((moveNo) => moveNo > 0)).toBe(true)

  const beforeRestart = session.getSnapshot()
  await session.restart()
  const afterRestart = session.getSnapshot()
  if (options.assertRestart) options.assertRestart(beforeRestart, afterRestart)
  else expect(afterRestart.state.moveNo).toBe(0)

  unsubscribe()
  session.dispose()
}
