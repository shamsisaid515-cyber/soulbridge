import { GoogleGenAI } from '@google/genai';
import type { Request, Response } from 'express';

const MAX_MESSAGE_LENGTH = 4000;
const MAX_CONTEXT_LENGTH = 2000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export default async function aiSupportHandler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Use POST to request an AI response.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'AI support is not configured for this deployment yet.' });
    return;
  }

  if (!isRecord(req.body)) {
    res.status(400).json({ error: 'Send a JSON request with a message.' });
    return;
  }

  const { message, tags, intensity, currentStruggle } = req.body;
  if (typeof message !== 'string' || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.` });
    return;
  }

  const safeTags = Array.isArray(tags)
    ? tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 20).map((tag) => tag.slice(0, 80))
    : [];
  const safeIntensity = typeof intensity === 'number' && intensity >= 1 && intensity <= 10 ? intensity : 5;
  const safeContext = typeof currentStruggle === 'string' ? currentStruggle.slice(0, MAX_CONTEXT_LENGTH) : '';
  const prompt = `You are SoulBridge's AI guide: an empathetic, supportive reflection companion, not a therapist.
The user selected these topics: ${safeTags.join(', ') || 'none'}.
Their self-reported intensity is ${safeIntensity}/10.
Their optional context is: ${safeContext || 'none'}.

The user said: ${message}

Respond with empathy and gentle validation in 2–4 concise sentences. Do not diagnose or claim to provide treatment. If the user describes immediate danger or self-harm, encourage contacting local emergency services or a crisis support service.`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    res.status(200).json({ response: result.text || 'I’m here to listen. Would you like to tell me a little more?' });
  } catch (error) {
    console.error('AI support request failed:', error);
    res.status(502).json({ error: 'The AI guide could not respond just now. Please try again later.' });
  }
}
