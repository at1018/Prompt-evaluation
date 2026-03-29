import { PerformanceMetrics, OutputValidationResult, RubricResult } from "@/shared/types";

export interface FinalizeResultInput {
    testCaseId: string;
    response: string;
    similarity: number;
    semanticScore: number;
    rubricScore: number;
    overallScore: number;
    validation: OutputValidationResult;
    rubricResults: RubricResult[];
    metrics: PerformanceMetrics;
    threshold: number;
}

export interface FinalizeResultOutput {
    testCaseId: string;
    response: string;
    similarity: number;
    semanticScore: number;
    rubricScore: number;
    overallScore: number;
    status: "pass" | "fail";
    validation: OutputValidationResult;
    rubricResults: RubricResult[];
    metrics: PerformanceMetrics;
}

export function finalizeResult(input: FinalizeResultInput): FinalizeResultOutput {
    const passedByScore = input.overallScore >= input.threshold;
    const passed = passedByScore && input.validation.passed;

    return {
        testCaseId: input.testCaseId,
        response: input.response,
        similarity: input.similarity,
        semanticScore: input.semanticScore,
        rubricScore: input.rubricScore,
        overallScore: input.overallScore,
        status: passed ? "pass" : "fail",
        validation: input.validation,
        rubricResults: input.rubricResults,
        metrics: input.metrics,
    };
}
