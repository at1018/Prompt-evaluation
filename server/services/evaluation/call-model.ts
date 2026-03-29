import { getResponse } from "@/server/lib/ai";
import { ProviderModelSelection } from "@/server/lib/provider-registry";
import { wrapProviderError } from "@/server/lib/provider-validation";

export interface ModelCallResult {
    responseText: string;
    usage?: {
        inputTokens?: number;
        outputTokens?: number;
        totalTokens?: number;
        [key: string]: any;
    };
    latencyMs: number;
}

export async function callModel(
    systemPrompt: string,
    userInput: string,
    config?: ProviderModelSelection
): Promise<ModelCallResult> {
    const providerId = config?.providerId || "bedrock";
    
    console.log(`[Call Model] Provider: ${providerId}, starting model invocation...`);
    
    const start = Date.now();
    
    try {
        const llmResult = await getResponse(systemPrompt, userInput, config);
        const latencyMs = Date.now() - start;

        console.log(`[Call Model] Provider: ${providerId}, model invocation completed in ${latencyMs}ms`);

        return {
            responseText: llmResult.text || "",
            usage: llmResult.usage,
            latencyMs,
        };
    } catch (error) {
        const latencyMs = Date.now() - start;
        console.error(`[Call Model] Provider: ${providerId}, error after ${latencyMs}ms:`, error);
        throw wrapProviderError(error, providerId);
    }
}
