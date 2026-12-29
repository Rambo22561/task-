import { AIExtractionResponse } from '../../types';
import { AIChatRequest, AIProvider } from './AIProvider';

export class GeminiServerProvider implements AIProvider {
  readonly name = 'gemini-server';

  async chatAndExtract(request: AIChatRequest): Promise<AIExtractionResponse> {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      let errorMsg = 'Unable to reach the AI assistant.';
      try {
        const data = (await response.json()) as { error?: string };
        if (data.error) errorMsg = data.error;
      } catch {
        // Fallback error message
      }
      throw new Error(errorMsg);
    }

    return (await response.json()) as AIExtractionResponse;
  }
}

export const defaultAIProvider: AIProvider = new GeminiServerProvider();
