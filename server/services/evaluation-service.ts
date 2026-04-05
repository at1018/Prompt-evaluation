import { getEmbedding } from '@/server/lib/ai';
import { createFallbackEvaluationResult } from '@/shared/lib/evaluation-factories';
import { getModelDefinition, resolveProviderModelSelection } from '@/shared/constants/models';
import { calculateOverallScore } from '@/shared/lib/evaluation-summary';
import { clamp, chunk, cosineSimilarity, templateReplace } from '@/shared/lib/utils';
import { EvaluationRequest, EvaluationResult } from '@/shared/types';
import { buildPrompt } from '@/server/services/evaluation/build-prompt';
import { callModel } from '@/server/services/evaluation/call-model';
import { validateOutput } from '@/server/services/evaluation/validate-output';
import { scoreResponse } from '@/server/services/evaluation/score-response';
import { computeMetrics } from '@/server/services/evaluation/metrics';
import { finalizeResult } from '@/server/services/evaluation/finalize-result';
import { wrapProviderError } from '@/server/lib/provider-validation';

export async function evaluatePrompt(request: EvaluationRequest): Promise<EvaluationResult[]> {
    const { systemPrompt, userInput, testCases, batchSize, threshold, modelId, providerId, rubrics = [] } = request;

    // DEBUG: Log incoming request
    console.log("🚨 DEBUG evaluatePrompt START:", {
        providerId,
        modelId,
        systemPromptLength: systemPrompt?.length,
        testCasesCount: testCases?.length,
    });

    if (!systemPrompt?.trim()) {
        throw new Error('System prompt is required');
    }

    if (!Array.isArray(testCases) || testCases.length === 0) {
        throw new Error('At least one test case is required');
    }

    const safeBatchSize = clamp(Number(batchSize) || 1, 1, 20);
    const safeThreshold = clamp(Number(threshold) || 0, 0, 100);
    const normalizedTestCases = testCases.map((testCase, index) => ({
        ...testCase,
        id: testCase.id || `tc-${Date.now()}-${index}`,
        input: (testCase.input?.trim() || testCase.title?.trim() || ''),
        expectedOutput: (testCase.expectedOutput?.trim() || testCase.expectedResult?.trim() || ''),
    }));

    console.log("NORMALIZED TEST CASES:", normalizedTestCases);

    const sanitizedTestCases = normalizedTestCases.filter(
        (testCase) =>
            testCase &&
            testCase.input.length > 0 &&
            testCase.expectedOutput.length > 0
    );

    if (sanitizedTestCases.length === 0) {
        throw new Error('No valid test cases were provided');
    }

    const selection = resolveProviderModelSelection(modelId, providerId);
    
    // DEBUG: Log FINAL provider selection
    console.log("🔥 DEBUG FINAL PROVIDER SELECTION:", {
        selectedProvider: selection.providerId,
        selectedModel: selection.modelId,
    });

    const modelMetadata = getModelDefinition(selection.modelId);
    const batches = chunk(sanitizedTestCases, safeBatchSize);

    console.log(`[Evaluation Service] Starting evaluation with provider: ${selection.providerId}, model: ${selection.modelId}, test cases: ${sanitizedTestCases.length}`);

    const allResults: EvaluationResult[] = [];

    for (const batch of batches) {
        const batchResults = await Promise.all(
            batch.map(async (testCase) => {
                const startTime = Date.now();

                try {
                    console.log(`[Evaluation Service] Evaluating test case: ${testCase.id}`);
                    
                    const finalSystemPrompt = templateReplace(systemPrompt, testCase.variables || {});
                    const finalUserInput = buildPrompt(testCase, systemPrompt, userInput);

                    const modelOutput = await callModel(finalSystemPrompt, finalUserInput, selection);
                    const { responseText, usage, latencyMs } = modelOutput;

                    const validationCheck = validateOutput(responseText, testCase.outputValidation);
                    const { semanticScore, rubricScore, rubricResults } = await scoreResponse(
                        responseText,
                        testCase.expectedOutput,
                        rubrics,
                        selection
                    );

                    const overallScore = calculateOverallScore(semanticScore, rubricScore, rubricResults);

                    const [responseEmbedding, expectedEmbedding] = await Promise.all([
                        getEmbedding(responseText, selection),
                        getEmbedding(testCase.expectedOutput, selection),
                    ]);

                    const similarity = clamp(cosineSimilarity(responseEmbedding, expectedEmbedding) * 100, 0, 100);

                    const metrics = computeMetrics(usage, latencyMs, modelMetadata?.pricing);

                    const finalized = finalizeResult({
                        testCaseId: testCase.id,
                        response: responseText,
                        similarity,
                        semanticScore,
                        rubricScore,
                        overallScore,
                        validation: validationCheck.validation,
                        rubricResults,
                        metrics,
                        threshold: safeThreshold,
                    });

                    console.log(`[Evaluation Service] Test case ${testCase.id} completed successfully, score: ${overallScore}`);
                    return finalized as EvaluationResult;
                } catch (error: unknown) {
                    const message = error instanceof Error ? error.message : 'Unknown evaluation error';
                    const latencyMs = Date.now() - startTime;

                    console.error(`[Evaluation Service] Test case ${testCase.id} failed after ${latencyMs}ms:`, error);

                    /**
                     * PROVIDER-SPECIFIC ERROR ATTRIBUTION:
                     * Include provider information in fallback result so users know which provider failed
                     */
                    return createFallbackEvaluationResult({
                        testCaseId: testCase.id,
                        message: `Provider (${selection.providerId}) error: ${message}`,
                        validationType: testCase.outputValidation?.type || 'none',
                        validationEnabled: Boolean(testCase.outputValidation && testCase.outputValidation.type !== 'none'),
                        latencyMs,
                    });
                }
            })
        );

        allResults.push(...batchResults);
    }

    console.log(`[Evaluation Service] Evaluation completed, results: ${allResults.length} test cases`);
    return allResults;
}

