import { OutputValidationConfig, OutputValidationResult } from "@/shared/types";
import { validateStructuredOutput } from "@/server/services/output-validation";

export interface OutputValidationCheckResult {
    isValid: boolean;
    validationErrors: string[];
    validation: OutputValidationResult;
}

export function validateOutput(
    response: string,
    validationRules?: OutputValidationConfig
): OutputValidationCheckResult {
    const validation = validateStructuredOutput(response, validationRules);

    const validationErrors: string[] = [];
    if (validation.enabled && !validation.passed) {
        validationErrors.push(validation.message);
    }

    return {
        isValid: validation.passed,
        validationErrors,
        validation,
    };
}
