import { generateText } from 'ai';
import { getModel, getResponse } from '@/server/lib/ai';
import { extractJson } from '@/shared/lib/utils';
import { OptimizePromptRequest, PromptOptimizationSuggestion } from '@/shared/types';

export async function optimizePrompt({
    currentPrompt,
    results,
    providerId,
    modelId,
}: OptimizePromptRequest): Promise<PromptOptimizationSuggestion> {
    if (!currentPrompt?.trim()) {
        throw new Error('Current prompt is required');
    }

    if (!Array.isArray(results) || results.length === 0) {
        throw new Error('Evaluation results are required');
    }

    let text: string;

    if (providerId === "huggingface") {
        // For Hugging Face, use getResponse
        const result = await getResponse("", currentPrompt, { providerId, modelId });
        text = result.text;
    } else {
        // For other providers, use the standard AI SDK
        const model = getModel({ providerId, modelId });
        const result = await generateText({
            model,
            prompt: currentPrompt,
            temperature: 0.2,
        });
        text = result.text;
    }

    return extractJson<PromptOptimizationSuggestion>(text);
}
