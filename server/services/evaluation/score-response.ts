import { getRubricScores, getSemanticScore } from "@/server/lib/evaluator";
import { calculateRubricScore } from "@/shared/lib/evaluation-summary";
import { RubricDefinition, RubricResult } from "@/shared/types";
import { LLMProviderId } from "@/shared/types";

interface ScoreResponseConfig {
    providerId?: LLMProviderId;
    modelId?: string;
}

export interface ScoreResponseResult {
    semanticScore: number;
    rubricScore: number;
    rubricResults: RubricResult[];
}

export async function scoreResponse(
    response: string,
    expected: string,
    rubrics: RubricDefinition[] = [],
    selection?: ScoreResponseConfig
): Promise<ScoreResponseResult> {
    console.log(`[Score Response] Provider: ${selection?.providerId || "bedrock"}, initiating scoring...`);

    try {
        /**
         * STRICT PROVIDER EXECUTION: No fallback, no silent failures.
         * Both scoring operations execute against the specified provider.
         * If either fails, the error propagates immediately.
         */
        const [semanticScore, rubricResults] = await Promise.all([
            getSemanticScore(response, expected, selection),
            getRubricScores(response, expected, rubrics, selection),
        ]);

        const rubricScore = calculateRubricScore(semanticScore, rubricResults);

        console.log(`[Score Response] Provider: ${selection?.providerId || "bedrock"}, scoring completed: semantic=${semanticScore}, rubric=${rubricScore}`);

        return {
            semanticScore,
            rubricScore,
            rubricResults,
        };
    } catch (error) {
        console.error(`[Score Response] Provider: ${selection?.providerId || "bedrock"}, scoring failed:`, error);
        throw error;
    }
}
