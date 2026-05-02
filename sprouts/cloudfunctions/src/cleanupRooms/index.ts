import { getCloudContext } from '../_shared/context'

export async function main() {
  const context = getCloudContext()
  const now = Date.now()
  const result = await context.db.collection('rooms').where({ expiresAt: context.db.command.lt(now) }).remove()
  return { ok: true, removed: result.deleted ?? result.stats?.removed ?? 0 }
}
