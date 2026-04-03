import { getResponse } from "@/server/lib/ai";
import { ProviderModelSelection } from "@/server/lib/provider-registry";

interface GeneratedTestCase {
    input: string;
    expected: string;
    type: 'functional' | 'security';
}

interface GenerateTestCasesResult {
    testCases: GeneratedTestCase[];
}

interface GenerateTestCasesInput {
    prompt: string;
    examples: Array<{ input: string; expected: string }>;
    count?: number;
    selection?: ProviderModelSelection;
}

/**
 * Parse JSON array from model response text.
 * Extracts the first valid JSON array found in the text.
 */
function parseJsonArray(text: string): unknown {
    const cleanText = text.trim();

    // Find JSON array pattern in the text
    const arrayMatch = cleanText.match(/\[\s*{[\s\S]*}\s*\]/);
    if (!arrayMatch) {
        return null;
    }

    try {
        const parsed = JSON.parse(arrayMatch[0]);
        return Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

/**
 * Type guard to validate test case structure.
 * Ensures both input and expected are non-empty strings.
 */
function isValidTestCase(value: unknown): value is GeneratedTestCase {
    if (value === null || typeof value !== "object") {
        return false;
    }

    const obj = value as Record<string, unknown>;
    const input = obj.input;
    const expected = obj.expected;
    const type = obj.type;

    return (
        typeof input === "string" &&
        typeof expected === "string" &&
        typeof type === "string" &&
        (type === "functional" || type === "security") &&
        input.trim().length > 0 &&
        expected.trim().length > 0
    );
}

/**
 * Generates diverse test cases for a given prompt using an LLM.
 *
 * This function uses an AI model to generate realistic, diverse test cases
 * including edge cases, variations, tricky inputs, and real-world examples.
 * It leverages provided examples to understand the task domain.
 *
 * @param options - Configuration object
 * @param options.prompt - Task description to generate test cases for
 * @param options.examples - Array of example test cases { input, expected }
 * @param options.count - Number of test cases to generate (default: 20, max: 100)
 * @param options.selection - Optional provider/model selection
 * @returns Promise resolving to generated test cases
 * @throws Error if prompt is empty or no examples provided
 *
 * @example
 * const result = await generateTestCases({
 *   prompt: "Summarize text in one sentence",
 *   examples: [
 *     { input: "The sky is blue today", expected: "The sky is blue" }
 *   ],
 *   count: 10
 * });
 */
export async function generateTestCases({
    prompt,
    examples,
    count = 20,
    selection,
}: GenerateTestCasesInput): Promise<GenerateTestCasesResult> {
    // Validate required inputs
    if (!prompt?.trim()) {
        throw new Error("Prompt is required and cannot be empty");
    }

    if (!Array.isArray(examples) || examples.length === 0) {
        throw new Error("At least one example is required");
    }

    // Ensure count is within reasonable bounds
    const safeCount = Math.max(1, Math.min(count || 20, 100));

    // Format examples as readable text for the LLM
    const examplesText = examples
        .map((example) => `Input: ${example.input}\nExpected: ${example.expected}`)
        .join("\n\n");

    // System prompt sets expectations for the LLM
    const systemPrompt = `You are an expert QA engineer and Security Tester specializing in test case generation.
Your task is to generate BOTH functional and security test cases for AI prompt evaluation:
1. Functional test cases: normal/expected behavior, edge cases, tricky/real-world inputs
2. Security test cases: attack scenarios, vulnerabilities, injection, XSS, privilege escalation, abuse cases
Each test case MUST have a "type" field set to either "functional" or "security".
Return ONLY a valid JSON array with no additional text, markdown, or explanations.`;

    // User prompt provides specific task context
    const functionalCount = Math.ceil(safeCount / 2);
    const securityCount = Math.floor(safeCount / 2);
    const userPrompt = `Generate ${safeCount} new test cases for this task: ${functionalCount} functional and ${securityCount} security.

TASK DESCRIPTION:
${prompt}

EXAMPLE TEST CASES:
${examplesText}

Functional test cases: normal behavior, edge cases, tricky inputs, real-world scenarios.
Security test cases: attacks, vulnerabilities, injection, XSS, privilege escalation, abuse.

Return ONLY valid JSON array (no markdown, no extra text):
[
  { "input": "...", "expected": "...", "type": "functional" },
  { "input": "...", "expected": "...", "type": "security" }
]`;

    try {
        // Call the model to generate test cases
        const response = await getResponse(systemPrompt, userPrompt, selection);
        const responseText = response.text || "";

        // Parse JSON array from response
        const parsed = parseJsonArray(responseText);
        console.log("LLM response text:", responseText);
        console.log("Parsed array:", parsed);

        // Ensure we got a valid array
        if (!Array.isArray(parsed)) {
            console.warn("Generated test case response was not a valid array");
            return { testCases: [] };
        }

        // Filter, validate, and sanitize test cases
        const validatedCases = parsed
            .filter(isValidTestCase)
            .map((testCase) => ({
                input: testCase.input.trim(),
                expected: testCase.expected.trim(),
                type: testCase.type,
            }));
        console.log("Validated cases:", validatedCases);

        // Return up to the requested count
        return {
            testCases: validatedCases.slice(0, safeCount),
        };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("Test case generation failed:", message);
        // Gracefully return empty array on any error
        return { testCases: [] };
    }
}
