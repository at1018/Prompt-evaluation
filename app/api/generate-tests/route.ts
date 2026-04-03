import { NextRequest, NextResponse } from "next/server";
import { generateTestCases } from "@/server/services/test-generator";

interface GenerateTestsRequest {
    prompt: string;
    examples: Array<{ input: string; expected: string }>;
    count?: number;
}

interface SuccessResponse {
    success: true;
    data: Array<{ input: string; expected: string; type: 'functional' | 'security' }>;
}

interface ErrorResponse {
    success: false;
    error: string;
}

type ApiResponse = SuccessResponse | ErrorResponse;

/**
 * POST /api/generate-tests
 *
 * Generate test cases using an LLM based on a task description and examples.
 *
 * Request body:
 * {
 *   prompt: string              // Task description
 *   examples: Array<{           // Example test cases
 *     input: string
 *     expected: string
 *   }>
 *   count?: number              // Number of test cases to generate (1-100, default: 20)
 * }
 *
 * Response:
 * {
 *   success: true,
 *   data: [ { input, expected }, ... ]
 * }
 *
 * Error response:
 * {
 *   success: false,
 *   error: "Error message"
 * }
 */
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse>> {
    try {
        // Parse request body
        const body = await request.json();

        // Type assertion with validation
        const payload = body as unknown;
        if (payload === null || typeof payload !== "object") {
            return NextResponse.json(
                {
                    success: false,
                    error: "Request body must be a JSON object",
                },
                { status: 400 }
            );
        }

        // Validate required fields
        const obj = payload as Record<string, unknown>;
        const prompt = obj.prompt;
        const examples = obj.examples;
        const count = obj.count as unknown;

        // Validate prompt
        if (typeof prompt !== "string" || !prompt.trim()) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Field "prompt" is required and must be a non-empty string',
                },
                { status: 400 }
            );
        }

        // Validate examples
        if (!Array.isArray(examples)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Field "examples" is required and must be an array',
                },
                { status: 400 }
            );
        }

        // Validate examples have at least one entry
        if (examples.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: "At least one example is required",
                },
                { status: 400 }
            );
        }

        // Validate example structure
        const validExamples = examples.every(
            (example) =>
                example !== null &&
                typeof example === "object" &&
                typeof (example as Record<string, unknown>).input === "string" &&
                typeof (example as Record<string, unknown>).expected === "string" &&
                ((example as Record<string, unknown>).input as string).trim().length > 0 &&
                ((example as Record<string, unknown>).expected as string).trim().length > 0
        );

        if (!validExamples) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Each example must have non-empty "input" and "expected" string fields',
                },
                { status: 400 }
            );
        }

        // Validate optional count parameter
        let safeCount = 20;
        if (count !== undefined) {
            if (typeof count !== "number" || count < 1 || count > 100 || !Number.isInteger(count)) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Field "count" must be an integer between 1 and 100',
                    },
                    { status: 400 }
                );
            }
            safeCount = count;
        }

        // Call the service
        const result = await generateTestCases({
            prompt: prompt.trim(),
            examples: examples as Array<{ input: string; expected: string }>,
            count: safeCount,
        });

        // Return success response
        return NextResponse.json(
            {
                success: true,
                data: result.testCases,
            },
            { status: 200 }
        );
    } catch (error) {
        // Log error for debugging
        console.error("Test case generation API error:", error);

        // Return generic error response
        const message = error instanceof Error ? error.message : "Failed to generate test cases";
        return NextResponse.json(
            {
                success: false,
                error: message,
            },
            { status: 500 }
        );
    }
}
