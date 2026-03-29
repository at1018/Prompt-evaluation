import { generateText } from 'ai';
import { getModel, getResponse } from '@/server/lib/ai';
import { extractJson } from '@/shared/lib/utils';
import { generateSecurityTests } from './security-test-service';
import { GeneratedTestCasePayload, LLMProviderId } from '@/shared/types';

export async function generateTestCases(
    systemPrompt: string,
    sampleInput: string,
    count = 5,
    selection?: { providerId?: LLMProviderId; modelId?: string },
    includeSecurity = false
): Promise<GeneratedTestCasePayload[] | { functionalTests: string; securityTests: string; combined: string }> {
    const requestedCount = Number.isFinite(count) ? Math.min(Math.max(Number(count), 1), 20) : 5;

    if (!systemPrompt?.trim()) {
        throw new Error('System prompt is required');
    }

    const prompt = `
      You are an expert QA and Prompt Engineer.
      Given the following System Prompt and a Sample Input, generate ${requestedCount} diverse and challenging test cases.
      Each test case must have a representative "input" and an "expectedOutput" that follows the logic of the System Prompt.

      Focus on variety:
      1. Edge cases (empty inputs, very long inputs, special characters).
      2. Different tones or intents.
      3. Potential failure points for the current prompt.

      SYSTEM PROMPT:
      "${systemPrompt}"

      SAMPLE INPUT:
      "${sampleInput}"

      Return the response as a valid JSON array of objects with "input" and "expectedOutput" fields.
      DO NOT return any other text or explanation.
    `;

    let text: string;

    if (selection?.providerId === "huggingface") {
        // For Hugging Face, use getResponse (which routes through execution.ts)
        const result = await getResponse(systemPrompt, prompt, selection);
        text = result.text;
    } else {
        // For other providers, use the standard AI SDK
        const model = getModel(selection);
        const result = await generateText({
            model,
            prompt,
            temperature: 0.3,
        });
        text = result.text;
    }

    const rawTestCases = extractJson<GeneratedTestCasePayload[]>(text);
    const testCases = rawTestCases
        .filter((testCase) => typeof testCase?.input === 'string' && typeof testCase?.expectedOutput === 'string')
        .map((testCase) => ({
            input: testCase.input.trim(),
            expectedOutput: testCase.expectedOutput.trim(),
        }))
        .filter((testCase) => testCase.input && testCase.expectedOutput);

    if (testCases.length === 0) {
        throw new Error('No valid test cases were generated');
    }

    // If security testing is not requested, return the functional test cases as before
    if (!includeSecurity) {
        return testCases;
    }

    // Generate security test cases
    const securityTests = await generateSecurityTests(systemPrompt);

    // Format functional tests as JSON string
    const functionalTestsJson = JSON.stringify(testCases, null, 2);

    // Combine both into a formatted output
    const combined = `
FUNCTIONAL TEST CASES:
${functionalTestsJson}

SECURITY TEST CASES:
${securityTests}
    `.trim();

    return {
        functionalTests: functionalTestsJson,
        securityTests,
        combined,
    };
}
