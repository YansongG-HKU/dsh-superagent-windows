import { afterEach, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { Agent, ModelSelection } from '@deepseek-ai/dsh-agent'
import { ReasoningEffortId } from '@deepseek-ai/dsh-llm'
import type { Session } from '@deepseek-ai/dsh-session'
import { initializeRoleModel } from '../src/app/role-models.ts'
const contexts: Context[] = []
afterEach(async () => { await Promise.all(contexts.splice(0).map(ctx => ctx.fiber.dispose())); vi.restoreAllMocks() })
/** Compares the complete selection, treating an absent effort as its own value, as DSH's AgentModel does. */
/** The root context stored on the fake Agent. */
const ctxOf = (agent: Agent) => (agent as unknown as { ctx: Context }).ctx
const same = (left: ModelSelection | null, right: ModelSelection | null) => left === right || (left !== null && right !== null
  && left.provider === right.provider && left.model === right.model && left.reasoningEffort === right.reasoningEffort)
/**
 * A Session log with the model-selection fold DSH's AgentModel reads, and an Agent.model that records a durable
 * `model/selection` event. DSH 0.4 fixes each step's route from this selection before prompt assembly and request.
 */
async function fixture() {
  const ctx = new Context(); contexts.push(ctx)
  const resolve = vi.fn(async (value: unknown) => value)
  const flush = vi.fn(async () => {})
  ctx.reflect.provide('llm', { resolveCallConfig: resolve })
  ctx.reflect.provide('sessionPersistence', { flush })
  const events: { type: string; data: unknown }[] = []
  let pending: ModelSelection | null = null
  let lastUsed: ModelSelection | null = null
  const session = {
    snapshotEvents: () => events,
    requestHeader: () => events.some(event => event.type === 'request/header'),
    append: vi.fn((type: string, data: unknown) => {
      const event = { type, data }; events.push(event)
      if (type === 'model/selection') pending = data as ModelSelection
      if (type === 'request/header') { lastUsed = (data as { config: ModelSelection }).config; if (same(pending, lastUsed)) pending = null }
      return event
    }),
  }
  const model = {
    current: (): ModelSelection => { const recorded = pending ?? lastUsed
      return recorded ? { ...recorded } : { provider: 'host', model: 'default', reasoningEffort: ReasoningEffortId('high') } },
    select: (selection: ModelSelection) => {
      if (same(pending ?? lastUsed, selection)) return
      session.append('model/selection', { provider: selection.provider, model: selection.model,
        ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }) })
    },
  }
  const agent = { ctx, session, model, options: { provider: 'host', model: 'default' } } as unknown as Agent
  const record = (selection: ModelSelection) => { session.append('request/header', { config: selection }) }
  return { ctx, agent, resolve, flush, model, record, events }
}
it('records the role model as the Session model selection without changing the host default', async () => {
  const { agent, resolve, flush, model, record } = await fixture()
  await initializeRoleModel(ctxOf(agent), agent, { provider: 'worker-provider', model: 'worker-model' })
  expect(resolve).toHaveBeenCalledWith({ provider: 'worker-provider', model: 'worker-model' })
  expect(model.current()).toEqual({ provider: 'worker-provider', model: 'worker-model' })
  expect(agent.session.snapshotEvents().filter(event => event.type === 'model/selection')).toHaveLength(1)
  expect((agent as unknown as { options: unknown }).options).toEqual({ provider: 'host', model: 'default' })
  expect(flush).toHaveBeenCalledOnce()
  // DSH records each request header from the fixed selection; a retry keeps the same role model.
  record({ provider: 'worker-provider', model: 'worker-model' })
  expect(model.current()).toEqual({ provider: 'worker-provider', model: 'worker-model' })
})
it('preserves reasoning effort resolved for the role model', async () => {
  const { agent, resolve, model } = await fixture()
  const effort = ReasoningEffortId('max')
  resolve.mockResolvedValueOnce({ provider: 'worker', model: 'deep', reasoningEffort: effort })
  await initializeRoleModel(ctxOf(agent), agent, { provider: 'worker', model: 'deep', reasoningEffort: 'max' })
  expect(resolve).toHaveBeenCalledWith({ provider: 'worker', model: 'deep', reasoningEffort: effort })
  expect(model.current()).toEqual({ provider: 'worker', model: 'deep', reasoningEffort: effort })
})
it('lets a later explicit selection win', async () => {
  const { agent, resolve, model, record } = await fixture()
  await initializeRoleModel(ctxOf(agent), agent, { provider: 'worker', model: 'one' })
  record({ provider: 'worker', model: 'one' })
  const manual = { provider: 'manual', model: 'two', reasoningEffort: ReasoningEffortId('low') }
  agent.model.select(manual)
  expect(model.current()).toEqual(manual)
  resolve.mockClear()
  await initializeRoleModel(ctxOf(agent), agent, { provider: 'worker', model: 'new' })
  expect(resolve).not.toHaveBeenCalled()
})
it.each(['header', 'selection'] as const)('keeps a resumed Session with an existing %s', async kind => {
  const { agent, resolve, events, record } = await fixture()
  const existing = { provider: 'existing', model: 'keep' }
  if (kind === 'header') record(existing)
  else events.push({ type: 'model/selection', data: existing })
  await initializeRoleModel(ctxOf(agent), agent, { provider: 'worker', model: 'new' })
  expect(resolve).not.toHaveBeenCalled()
})
it('leaves an unset role model to the host and records nothing when the route cannot be resolved', async () => {
  const { agent, resolve, model, events } = await fixture()
  await initializeRoleModel(ctxOf(agent), agent, null)
  expect(resolve).not.toHaveBeenCalled()
  expect(model.current()).toMatchObject({ provider: 'host', model: 'default' })
  resolve.mockRejectedValueOnce(new Error('unknown provider'))
  await expect(initializeRoleModel(ctxOf(agent), agent, { provider: 'unknown', model: 'x' })).rejects.toThrow('unknown provider')
  expect(events.some(event => event.type === 'model/selection')).toBe(false)
})
