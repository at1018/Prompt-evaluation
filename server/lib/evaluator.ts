import { generateText } from "ai";
import { getModel, getResponse } from "@/server/lib/ai";
import { extractJson, clamp } from "@/shared/lib/utils";
import { LLMProviderId, RubricDefinition, RubricResult } from "@/shared/types";
import { wrapProviderError } from "@/server/lib/provider-validation";

interface EvaluatorModelSelection {
    providerId?: LLMProviderId;
    modelId?: string;
}

export async function getSemanticScore(
    responseText: string,
    expectedOutput: string,
    selection?: EvaluatorModelSelection
): Promise<number> {
    const prompt = `
        Evaluate how well an LLM response matches an expected output for a prompt-evaluation tool.

        LLM Response: "${responseText}"
        Expected Output: "${expectedOutput}"

        Instructions:
        1. Ignore conversational filler and stylistic differences unless they change meaning.
        2. Focus on whether the response preserves the expected intent, constraints, and critical facts.
        3. Penalize contradictions, missing required actions, hallucinated details, or safety failures.
        4. Return only one integer from 0 to 100.

        Score (0-100):
    `;

    try {
        console.log("[Semantic Score] Initiating semantic scoring...");
        let text: string;

        if (selection?.providerId === "huggingface") {
            const result = await getResponse("", prompt, selection);
            text = result.text;
        } else {
            const { text: generatedText } = await generateText({
                model: getModel(selection),
                prompt,
                temperature: 0,
            });
            text = generatedText;
        }

        const match = text.match(/\d{1,3}/);
        if (!match) {
            console.warn("[Semantic Score] No numeric score found in response, returning 0");
            return 0;
        }

        const score = clamp(Number.parseInt(match[0], 10), 0, 100);
        console.log(`[Semantic Score] Scoring completed: ${score}`);
        return score;
    } catch (error) {
        console.error("[Semantic Score] Error during semantic scoring:", error);
        const wrappedError = wrapProviderError(error, selection?.providerId || "unknown");
        throw wrappedError;
    }
}

interface RubricEvaluationResponse {
    rubricResults: Array<{
        rubricId: string;
        score: number;
        reasoning: string;
    }>;
}

export async function getRubricScores(
    responseText: string,
    expectedOutput: string,
    rubrics: RubricDefinition[],
    selection?: EvaluatorModelSelection
): Promise<RubricResult[]> {
    const enabledRubrics = rubrics.filter((rubric) => rubric.enabled);

    if (enabledRubrics.length === 0) {
        console.log("[Rubric Scores] No enabled rubrics found, returning empty array");
        return [];
    }

    const prompt = `
        Evaluate an LLM response against the expected output using the provided scoring rubrics.

        RESPONSE:
        """${responseText}"""

        EXPECTED OUTPUT:
        """${expectedOutput}"""

        RUBRICS:
        ${enabledRubrics.map((rubric) => `- id: ${rubric.id}\n  name: ${rubric.name}\n  description: ${rubric.description}`).join("\n")}

        Instructions:
        1. Score each rubric from 0 to 100.
        2. Be strict about missing requirements, contradictions, and weak compliance.
        3. Keep each reasoning short and specific.
        4. Return only valid JSON in this exact shape:
        {
          "rubricResults": [
            { "rubricId": "accuracy", "score": 82, "reasoning": "..." }
          ]
        }
    `;

    try {
        console.log(`[Rubric Scores] Initiating rubric scoring for ${enabledRubrics.length} rubrics...`);
        let text: string;

        if (selection?.providerId === "huggingface") {
            const result = await getResponse("", prompt, selection);
            text = result.text;
        } else {
            const { text: generatedText } = await generateText({
                model: getModel(selection),
                prompt,
                temperature: 0,
            });
            text = generatedText;
        }

        const payload = extractJson<RubricEvaluationResponse>(text);
        
        const results = enabledRubrics.map((rubric) => {
            const matchedResult = payload.rubricResults.find((item) => item.rubricId === rubric.id);

            return {
                rubricId: rubric.id,
                name: rubric.name,
                weight: rubric.weight,
                score: clamp(matchedResult?.score ?? 0, 0, 100),
                reasoning: matchedResult?.reasoning || "No rubric reasoning returned.",
            };
        });

        console.log(`[Rubric Scores] Rubric scoring completed for ${results.length} rubrics`);
        return results;
    } catch (error) {
        console.error("[Rubric Scores] Error during rubric scoring:", error);
        const wrappedError = wrapProviderError(error, selection?.providerId || "bedrock");
        throw wrappedError;
    }
}
