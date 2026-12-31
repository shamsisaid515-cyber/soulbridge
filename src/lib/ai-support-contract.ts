export interface AiSupportRequest {
  message: string;
  tags: string[];
  intensity: number;
  currentStruggle: string;
}

export interface AiSupportSuccess {
  response: string;
}

export interface AiSupportError {
  error: string;
}

export type AiSupportConfiguration =
  | { configured: true }
  | { configured: false; error: string };

export type AiSupportStatus = 'checking' | 'configured' | 'unavailable';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isAiSupportRequest(value: unknown): value is AiSupportRequest {
  return isRecord(value)
    && typeof value.message === 'string'
    && Array.isArray(value.tags)
    && value.tags.every((tag) => typeof tag === 'string')
    && typeof value.intensity === 'number'
    && typeof value.currentStruggle === 'string';
}

export function isAiSupportConfiguration(value: unknown): value is AiSupportConfiguration {
  return isRecord(value) && (
    value.configured === true
    || (value.configured === false && typeof value.error === 'string')
  );
}

export function isAiSupportSuccess(value: unknown): value is AiSupportSuccess {
  return isRecord(value) && typeof value.response === 'string';
}

export function isAiSupportError(value: unknown): value is AiSupportError {
  return isRecord(value) && typeof value.error === 'string';
}
