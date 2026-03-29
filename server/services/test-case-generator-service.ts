import { generateText } from 'ai';
import { getModel, getResponse } from '@/server/lib/ai';
import { extractJson } from '@/shared/lib/utils';
import { generateSecurityTests } from './security-test-service';
import { GeneratedTestCasePayload, LLMProviderId, StructuredTestCase, StructuredTestCasesResponse } from '@/shared/types';

interface StructuredTestCase {
    id: string;
    title: string;
    description: string;
    steps: string[];
    expectedResult: string;
    severity: "Low" | "Medium" | "High";
    riskExplanation: string;
    suggestedFix: string;
}

interface StructuredTestCasesResponse {
    functional: StructuredTestCase[];
    security: StructuredTestCase[];
    raw?: string;
}

export async function generateTestCases(
    systemPrompt: string,
    sampleInput: string,
    count = 5,
    selection?: { providerId?: LLMProviderId; modelId?: string },
    includeSecurity = false
): Promise<StructuredTestCasesResponse> {
    const requestedCount = Number.isFinite(count) ? Math.min(Math.max(Number(count), 1), 20) : 5;

    if (!systemPrompt?.trim()) {
        throw new Error('System prompt is required');
    }

    const prompt = `
Analyze the following system or feature and generate test cases.

You MUST return ONLY valid JSON in the following format:

{
  "functional": [
    {
      "id": "TC-001",
      "title": "",
      "description": "",
      "steps": ["Step 1", "Step 2"],
      "expectedResult": "",
      "severity": "Low | Medium | High",
      "riskExplanation": "",
      "suggestedFix": ""
    }
  ],
  "security": [
    {
      "id": "SEC-001",
      "title": "",
      "description": "",
      "steps": ["Step 1", "Step 2"],
      "expectedResult": "",
      "severity": "Low | Medium | High",
      "riskExplanation": "",
      "suggestedFix": ""
    }
  ]
}

Rules:
- Do NOT return plain text
- Do NOT include explanation outside JSON
- Ensure valid JSON (no trailing commas)
- Always include both "functional" and "security" arrays
- Generate ${includeSecurity ? requestedCount : 0} security test cases
- Generate ${requestedCount} functional test cases

Feature/System Description:
"${systemPrompt}"

Sample Input:
"${sampleInput}"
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

    // Clean response if AI wraps JSON in code blocks
    text = text.replace(/```json|```/g, "").trim();

    let parsed: StructuredTestCasesResponse;

    try {
        parsed = JSON.parse(text);
    } catch (e) {
        // Parsing failed, return fallback
        parsed = {
            functional: [],
            security: [],
            raw: text
        };
    }

    // Validate the structure
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.functional) || !Array.isArray(parsed.security)) {
        parsed = {
            functional: [],
            security: [],
            raw: text
        };
    }

    // Ensure all required fields are present and have correct types
    const validateTestCase = (tc: any): tc is StructuredTestCase => {
        return typeof tc === 'object' &&
               typeof tc.id === 'string' &&
               typeof tc.title === 'string' &&
               typeof tc.description === 'string' &&
               Array.isArray(tc.steps) &&
               typeof tc.expectedResult === 'string' &&
               ['Low', 'Medium', 'High'].includes(tc.severity) &&
               typeof tc.riskExplanation === 'string' &&
               typeof tc.suggestedFix === 'string';
    };

    parsed.functional = parsed.functional.filter(validateTestCase);
    parsed.security = parsed.security.filter(validateTestCase);

    // For backward compatibility, if includeSecurity is false, still return structured but with empty security
    // Actually, always return structured now
    return parsed;
}
