import { templateReplace } from "@/shared/lib/utils";
import { TestCase } from "@/shared/types";

export function buildPrompt(testCase: TestCase, systemPrompt: string, template: string): string {
    const replacedInput = templateReplace(template, testCase.variables || {});

    if (testCase.conversation && testCase.conversation.length > 0) {
        const transcript = testCase.conversation
            .map((turn, index) => `${index + 1}. ${turn.role.toUpperCase()}: ${turn.content}`)
            .join("\n");

        return [
            replacedInput,
            "",
            "Conversation Transcript:",
            transcript,
            testCase.input ? `Final Scenario Goal: ${testCase.input}` : "",
        ]
            .filter(Boolean)
            .join("\n");
    }

    if (testCase.input) {
        return `${replacedInput}\n\nContext: ${testCase.input}`;
    }

    return replacedInput;
}
