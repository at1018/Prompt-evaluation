import { PerformanceMetrics } from "@/shared/types";
import { ModelPricing } from "@/shared/constants/models";

export function computeMetrics(
    usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number } = {},
    latencyMs: number,
    pricing?: ModelPricing
): PerformanceMetrics {
    const promptTokens = usage.inputTokens ?? 0;
    const completionTokens = usage.outputTokens ?? 0;
    const totalTokens = usage.totalTokens ?? promptTokens + completionTokens;

    const inputPer1M = pricing?.inputPer1M ?? 0;
    const outputPer1M = pricing?.outputPer1M ?? 0;

    const costUsd =
        (promptTokens / 1_000_000) * inputPer1M +
        (completionTokens / 1_000_000) * outputPer1M;

    return {
        latencyMs,
        tokens: {
            prompt: promptTokens,
            completion: completionTokens,
            total: totalTokens,
        },
        costUsd,
    };
}
