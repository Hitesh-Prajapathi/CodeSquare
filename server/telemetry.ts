import { CallbackHandler } from '@langfuse/langchain'
import { LangfuseSpanProcessor } from '@langfuse/otel'
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node'

let provider: NodeTracerProvider | null = null
let initialized = false

const secretPattern = /(password|api[_-]?key|token|secret)\s*[:=]\s*["'][^"'\n]+["']/gi
const keyPattern = /\b(gsk_|gh[pousr]_|sk-|pk-lf-|sk-lf-)[\w-]{12,}/g
const emailPattern = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi

function redactValue(value: unknown): unknown {
  if (typeof value === 'string') {
    if (process.env.LANGFUSE_MASK_CONTENT !== 'false') return '[masked]'
    return value
      .replace(secretPattern, '$1=[redacted]')
      .replace(keyPattern, '[redacted]')
      .replace(emailPattern, '[email]')
  }
  if (Array.isArray(value)) return value.map(redactValue)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactValue(v)]))
  }
  return value
}

export function isTelemetryEnabled() {
  return Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY)
}

export function initTelemetry() {
  if (initialized || !isTelemetryEnabled()) return
  initialized = true
  try {
    provider = new NodeTracerProvider({
      spanProcessors: [
        new LangfuseSpanProcessor({
          publicKey: process.env.LANGFUSE_PUBLIC_KEY,
          secretKey: process.env.LANGFUSE_SECRET_KEY,
          baseUrl: process.env.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com',
          environment: process.env.NODE_ENV || 'development',
          timeout: 4,
          mediaUploadEnabled: false,
          mask: ({ data }) => redactValue(data),
        }),
      ],
    })
    provider.register()
  } catch (e) {
    console.error('Langfuse init skipped:', (e as Error).name)
    provider = null
  }
}

export function createTelemetry(meta: {
  feature: 'assistant' | 'html-convert'
  sessionId?: string
  tags?: string[]
  metadata?: Record<string, string | number | boolean>
}) {
  initTelemetry()
  if (!provider) return { callbacks: [] as CallbackHandler[], flush: async () => {} }
  const handler = new CallbackHandler({
    sessionId: meta.sessionId,
    tags: ['codesquare', meta.feature, ...(meta.tags ?? [])],
    traceMetadata: {
      feature: meta.feature,
      model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
      ...meta.metadata,
    },
  })
  const flush = async () => {
    try {
      await Promise.race([
        provider!.forceFlush(),
        new Promise<void>((resolve) => setTimeout(resolve, 2500).unref()),
      ])
    } catch {
      /* Telemetry must never break a reviewer request. */
    }
  }
  return { callbacks: [handler], flush }
}

export async function shutdownTelemetry() {
  if (!provider) return
  try {
    await Promise.race([
      provider.shutdown(),
      new Promise<void>((resolve) => setTimeout(resolve, 3000).unref()),
    ])
  } catch {
    /* Ignore exporter shutdown errors on exit. */
  }
  provider = null
}
