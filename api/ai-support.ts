import { GoogleGenAI } from '@google/genai';
import type { Request, Response } from 'express';
import type {
  AiSupportConfiguration,
  AiSupportError,
  AiSupportRequest,
  AiSupportSuccess,
} from '../src/lib/ai-support-contract';

const MAX_MESSAGE_LENGTH = 4000;
const MAX_CONTEXT_LENGTH = 2000;

function isAiSupportRequest(value: unknown): value is AiSupportRequest {
  return typeof value === 'object'
    && value !== null
    && 'message' in value
    && typeof value.message === 'string'
    && 'tags' in value
    && Array.isArray(value.tags)
    && value.tags.every((tag) => typeof tag === 'string')
    && 'intensity' in value
    && typeof value.intensity === 'number'
    && 'currentStruggle' in value
    && typeof value.currentStruggle === 'string';
}

export default async function aiSupportHandler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const configuration: AiSupportConfiguration = process.env.GEMINI_API_KEY
      ? { configured: true }
      : { configured: false, error: 'AI support is not configured for this deployment yet.' };
    res.status(configuration.configured ? 200 : 503).json(configuration);
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    const error: AiSupportError = { error: 'Use GET to check availability or POST to request an AI response.' };
    res.status(405).json(error);
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error: AiSupportError = { error: 'AI support is not configured for this deployment yet.' };
    res.status(503).json(error);
    return;
  }

  const body: unknown = req.body;
  if (!isAiSupportRequest(body)) {
    const error: AiSupportError = { error: 'Send a valid AI support request.' };
    res.status(400).json(error);
    return;
  }

  const { message, tags, intensity, currentStruggle }: AiSupportRequest = body;
  if (!message.trim() || message.length > MAX_MESSAGE_LENGTH) {
    const error: AiSupportError = { error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.` };
    res.status(400).json(error);
    return;
  }
  if (
    tags.length > 20
    || tags.some((tag) => tag.length > 80)
    || !Number.isInteger(intensity)
    || intensity < 1
    || intensity > 10
    || currentStruggle.length > MAX_CONTEXT_LENGTH
  ) {
    const error: AiSupportError = { error: 'The AI support request contains fields outside the allowed limits.' };
    res.status(400).json(error);
    return;
  }

  const prompt = `You are SoulBridge's AI guide: an empathetic, supportive reflection companion, not a therapist.
The user selected these topics: ${tags.join(', ') || 'none'}.
Their self-reported intensity is ${intensity}/10.
Their optional context is: ${currentStruggle || 'none'}.

The user said: ${message}

Respond with empathy and gentle validation in 2–4 concise sentences. Do not diagnose or claim to provide treatment. If the user describes immediate danger or self-harm, encourage contacting local emergency services or a crisis support service.`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    const success: AiSupportSuccess = {
      response: result.text || 'I’m here to listen. Would you like to tell me a little more?',
    };
    res.status(200).json(success);
  } catch (error) {
    console.error('AI support request failed:', error);
    const response: AiSupportError = { error: 'The AI guide could not respond just now. Please try again later.' };
    res.status(502).json(response);
  }
}
