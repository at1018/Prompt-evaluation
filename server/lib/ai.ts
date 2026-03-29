import { embed, generateText } from "ai";
import { resolveEmbeddingSelection, resolveLanguageSelection, ProviderModelSelection } from "@/server/lib/provider-registry";
import { getProviderAdapter } from "@/server/lib/provider-registry";
import { validateProviderConfiguration, wrapProviderError } from "@/server/lib/provider-validation";
import { executeProvider } from "@/server/lib/providers/execution";

export function getModel(selection?: ProviderModelSelection) {
    const resolved = resolveLanguageSelection(selection);
    
    // Validate provider configuration before using it
    validateProviderConfiguration(resolved.providerId);
    console.log(`[AI Model] Selected Provider: ${resolved.providerId}, Model: ${resolved.modelId}`);
    
    return getProviderAdapter(resolved.providerId).languageModel(resolved.modelId);
}

export async function getResponse(
    systemPrompt: string,
    userInput: string,
    selection?: ProviderModelSelection
) {
    const resolved = resolveLanguageSelection(selection);
    const providerId = resolved.providerId;

    console.log(`[AI Response] Provider: ${providerId}, initiating text generation...`);

    try {
        // Validate provider before calling
        validateProviderConfiguration(providerId);

        const model = getProviderAdapter(providerId).languageModel(resolved.modelId);

        const result = await generateText({
            model,
            system: systemPrompt,
            prompt: userInput,
        });

        console.log(`[AI Response] Provider: ${providerId}, generation completed successfully`);
        return result;
    } catch (error) {
        console.error(`[AI Response] Provider: ${providerId}, error occurred:`, error);
        throw wrapProviderError(error, providerId);
    }
}

export async function getEmbedding(text: string, selection?: ProviderModelSelection) {
    const resolved = resolveEmbeddingSelection(selection);
    const providerId = resolved.providerId;

    console.log(`[AI Embedding] Provider: ${providerId}, initiating embedding generation...`);

    try {
        // Validate provider before calling
        validateProviderConfiguration(providerId);

        const adapter = getProviderAdapter(providerId);

        if (!adapter.embeddingModel) {
            throw new Error(`Provider "${providerId}" does not support embeddings.`);
        }

        const { embedding } = await embed({
            model: adapter.embeddingModel(resolved.modelId),
            value: text,
        });

        console.log(`[AI Embedding] Provider: ${providerId}, embedding generated successfully`);
        return embedding;
    } catch (error) {
        console.error(`[AI Embedding] Provider: ${providerId}, error occurred:`, error);
        throw wrapProviderError(error, providerId);
    }
}
