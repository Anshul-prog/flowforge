import { QdrantClient } from '@qdrant/js-client-rest';
import OpenAI from 'openai';

/**
 * Vector memory (RAG) backed by Qdrant Cloud + OpenAI embeddings.
 * Collection: `flowforge-memory`, 1536-dim cosine (text-embedding-3-small).
 */
export const MEMORY_COLLECTION = 'flowforge-memory';
const VECTOR_SIZE = 1536;
const EMBEDDING_MODEL = 'text-embedding-3-small';

let qdrant: QdrantClient | undefined;
let openai: OpenAI | undefined;
let collectionReady = false;

function client(): QdrantClient {
  if (!qdrant) {
    const url = process.env.QDRANT_URL;
    if (!url) {
      throw new Error('QDRANT_URL is not set');
    }
    qdrant = new QdrantClient({ url, apiKey: process.env.QDRANT_API_KEY });
  }
  return qdrant;
}

function embedder(): OpenAI {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set');
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
}

/** Creates the memory collection if it doesn't exist. Idempotent and cached per process. */
export async function ensureMemoryCollection(): Promise<void> {
  if (collectionReady) {
    return;
  }
  const { collections } = await client().getCollections();
  if (!collections.some((c) => c.name === MEMORY_COLLECTION)) {
    await client().createCollection(MEMORY_COLLECTION, {
      vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
    });
  }
  // Qdrant rejects filters on un-indexed payload keys, so index orgId (used to scope memory).
  try {
    await client().createPayloadIndex(MEMORY_COLLECTION, {
      field_name: 'orgId',
      field_schema: 'keyword',
      wait: true,
    });
  } catch {
    // index already exists — ignore
  }
  collectionReady = true;
}

export async function embed(text: string): Promise<number[]> {
  const response = await embedder().embeddings.create({ model: EMBEDDING_MODEL, input: text });
  return response.data[0]?.embedding ?? [];
}

export interface MemoryHit {
  id: string | number;
  score: number;
  text: string;
  metadata: Record<string, unknown>;
}

/** Embeds and stores a memory with arbitrary metadata (e.g. orgId, workflowId). */
export async function upsertMemory(text: string, metadata: Record<string, unknown> = {}): Promise<void> {
  await ensureMemoryCollection();
  const vector = await embed(text);
  await client().upsert(MEMORY_COLLECTION, {
    wait: true,
    points: [{ id: randomId(), vector, payload: { text, ...metadata } }],
  });
}

/** Semantic search; `filter` is a Qdrant filter (e.g. scope by orgId). */
export async function searchMemory(
  query: string,
  limit = 4,
  filter?: Record<string, unknown>,
): Promise<MemoryHit[]> {
  await ensureMemoryCollection();
  const vector = await embed(query);
  const results = await client().search(MEMORY_COLLECTION, {
    vector,
    limit,
    with_payload: true,
    filter: filter as never,
  });
  return results.map((r) => {
    const payload = (r.payload as Record<string, unknown> | null) ?? {};
    return { id: r.id, score: r.score, text: String(payload.text ?? ''), metadata: payload };
  });
}

function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
