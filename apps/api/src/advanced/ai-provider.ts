import OpenAI from 'openai';
import { tuning } from '../../../../packages/config/src/advanced.js';
import { check } from '../core/errors.js';
export type Turn = { role: 'system' | 'user' | 'assistant'; content: string };
export interface TutorProvider {
  readonly model: string;
  embed(texts: string[], signal?: AbortSignal): Promise<number[][]>;
  safe(text: string, signal: AbortSignal): Promise<boolean>;
  generate(
    turns: Turn[],
    emit: (text: string) => Promise<void>,
    signal: AbortSignal,
  ): Promise<{ input: number; output: number }>;
}
export class OpenAITutor implements TutorProvider {
  get model() {
    return tuning.OPENAI_MODEL ?? '';
  }
  client() {
    check(
      this.model &&
        tuning.OPENAI_API_KEY &&
        tuning.AI_INPUT_USD_PER_MILLION !== undefined &&
        tuning.AI_OUTPUT_USD_PER_MILLION !== undefined,
      503,
      'AI_UNCONFIGURED',
      'Mitra AI is unavailable',
    );
    return new OpenAI({ apiKey: tuning.OPENAI_API_KEY, maxRetries: 2, timeout: 20000 });
  }
  async embed(input: string[], signal?: AbortSignal) {
    check(tuning.OPENAI_EMBED_MODEL, 503, 'EMBED_UNCONFIGURED', 'Embedding service is unavailable');
    const r = await this.client().embeddings.create(
      { model: tuning.OPENAI_EMBED_MODEL, input, dimensions: tuning.EMBED_DIMENSIONS },
      { signal },
    );
    return r.data.sort((a, b) => a.index - b.index).map((e) => e.embedding);
  }
  async safe(input: string, signal: AbortSignal) {
    const r = await this.client().moderations.create(
      { input, model: tuning.OPENAI_MODERATION_MODEL },
      { signal },
    );
    return r.results.length > 0 && r.results.every((v) => !v.flagged);
  }
  async generate(messages: Turn[], emit: (s: string) => Promise<void>, signal: AbortSignal) {
    const stream = await this.client().chat.completions.create(
      {
        model: this.model,
        messages,
        max_completion_tokens: tuning.AI_OUTPUT_TOKENS,
        stream: true,
        stream_options: { include_usage: true },
      },
      { signal },
    );
    let usage: { input: number; output: number } | undefined;
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta.content;
      if (text) await emit(text);
      if (chunk.usage)
        usage = { input: chunk.usage.prompt_tokens, output: chunk.usage.completion_tokens };
    }
    check(usage, 502, 'AI_USAGE', 'Provider omitted usage information');
    return usage;
  }
}
