import { beforeEach, describe, expect, it, vi } from "vitest";

const generateTextMock = vi.fn();
const getModelMock = vi.fn();

vi.mock("ai", () => ({
    generateText: generateTextMock,
}));

vi.mock("@/server/lib/ai", () => ({
    getModel: getModelMock,
}));

describe("generateTestCases", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getModelMock.mockReturnValue({ id: "mock-model" });
    });

    it("validates the required system prompt", async () => {
        const { generateTestCases } = await import("@/server/services/test-case-generator-service");

        await expect(generateTestCases("", "sample", 3)).rejects.toThrow("System prompt is required");
        expect(generateTextMock).not.toHaveBeenCalled();
    });

    it("sanitizes generated test cases and clamps the requested count", async () => {
        const { generateTestCases } = await import("@/server/services/test-case-generator-service");

        generateTextMock.mockResolvedValue({
            text: `{
  "functional": [
    {"id": "TC-001", "title": "Test", "description": "Test", "steps": ["Step"], "expectedResult": "Result", "severity": "Low", "riskExplanation": "Risk", "suggestedFix": "Fix"},
    {"id": "TC-002", "title": "Test2", "description": "Test2", "steps": ["Step2"], "expectedResult": "Result2", "severity": "Medium", "riskExplanation": "Risk2", "suggestedFix": "Fix2"}
  ],
  "security": []
}`,
        });

        const result = await generateTestCases("System prompt", "Sample", 99);

        expect(result).toEqual({
            functional: [
                { id: "TC-001", title: "Test", description: "Test", steps: ["Step"], expectedResult: "Result", severity: "Low", riskExplanation: "Risk", suggestedFix: "Fix" },
                { id: "TC-002", title: "Test2", description: "Test2", steps: ["Step2"], expectedResult: "Result2", severity: "Medium", riskExplanation: "Risk2", suggestedFix: "Fix2" }
            ],
            security: []
        });
        expect(getModelMock).toHaveBeenCalledTimes(1);
        expect(generateTextMock).toHaveBeenCalledWith(
            expect.objectContaining({
                model: { id: "mock-model" },
                temperature: 0.3,
                prompt: expect.stringContaining("Generate 20 functional test cases"),
            })
        );
    });

    it("returns empty arrays when no valid test cases are generated", async () => {
        const { generateTestCases } = await import("@/server/services/test-case-generator-service");

        generateTextMock.mockResolvedValue({
            text: '{"functional":[],"security":[]}',
        });

        const result = await generateTestCases("Prompt", "Sample", 1);
        expect(result).toEqual({ functional: [], security: [] });
    });
});
