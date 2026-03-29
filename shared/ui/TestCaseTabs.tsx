import { useState } from "react";
import { TestCaseCard } from "./TestCaseCard";

export interface TestCaseData {
  id: string;
  title: string;
  description: string;
  steps: string[];
  expectedResult: string;
  severity: "High" | "Medium" | "Low";
  riskExplanation: string;
  suggestedFix: string;
}

interface TestCaseTabsProps {
  data?: {
    functional?: TestCaseData[];
    security?: TestCaseData[];
  };
  rawText?: string;
}

export function TestCaseTabs({ data, rawText }: TestCaseTabsProps) {
  const [activeTab, setActiveTab] = useState<"functional" | "security">("functional");

  // Try to parse structured data
  const parsedData = data || parseTestCasesFromText(rawText || "");

  const functionalTests = parsedData?.functional || [];
  const securityTests = parsedData?.security || [];

  // If no structured data, fallback to raw text
  if (!parsedData || (functionalTests.length === 0 && securityTests.length === 0)) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <h3 className="mb-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">Expected Output</h3>
        <pre className="whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{rawText || "No output available"}</pre>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
      <div className="border-b border-zinc-200 dark:border-zinc-700">
        <div className="flex">
          <button
            onClick={() => setActiveTab("functional")}
            className={`px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "functional"
                ? "border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Functional Tests ({functionalTests.length})
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "security"
                ? "border-b-2 border-red-500 text-red-600 dark:text-red-400"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            Security Tests ({securityTests.length})
          </button>
        </div>
      </div>

      <div className="p-4">
        {activeTab === "functional" && (
          <div className="space-y-4">
            {functionalTests.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">No functional tests available</p>
            ) : (
              functionalTests.map((testCase) => (
                <TestCaseCard key={testCase.id} testCase={testCase} />
              ))
            )}
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-4">
            {securityTests.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">No security tests available</p>
            ) : (
              securityTests.map((testCase) => (
                <TestCaseCard key={testCase.id} testCase={testCase} />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function parseTestCasesFromText(text: string): { functional?: TestCaseData[]; security?: TestCaseData[] } | null {
  if (!text?.trim()) return null;

  try {
    // Try to parse as JSON first
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && (parsed.functional || parsed.security)) {
      return parsed;
    }
  } catch {
    // Not JSON, try to parse text format
  }

  // Parse the combined text format from generate-test-cases
  const functionalSection = text.match(/FUNCTIONAL TEST CASES:\s*([\s\S]*?)(?=SECURITY TEST CASES:|$)/i);
  const securitySection = text.match(/SECURITY TEST CASES:\s*([\s\S]*?)$/i);

  const result: { functional?: TestCaseData[]; security?: TestCaseData[] } = {};

  // Parse functional tests (should be JSON)
  if (functionalSection) {
    try {
      const functionalJson = JSON.parse(functionalSection[1].trim());
      if (Array.isArray(functionalJson)) {
        result.functional = functionalJson.map((tc: any, index: number) => ({
          id: `TC-F${index + 1}`,
          title: `Functional Test ${index + 1}`,
          description: `Test case for input: ${tc.input}`,
          steps: [`Provide the input: ${tc.input}`],
          expectedResult: tc.expectedOutput,
          severity: "Medium" as const,
          riskExplanation: "Functional test to ensure correct behavior",
          suggestedFix: "Review and update the expected output if needed"
        }));
      }
    } catch {
      // Could not parse functional tests
    }
  }

  // Parse security tests (text format)
  if (securitySection) {
    const securityText = securitySection[1].trim();
    const securityTests: TestCaseData[] = [];
    let currentTest: Partial<TestCaseData> | null = null;
    let testIndex = 1;

    const lines = securityText.split('\n').map(line => line.trim()).filter(line => line);

    for (const line of lines) {
      if (line.match(/^\d+\./)) {
        // New test case
        if (currentTest && currentTest.title) {
          securityTests.push({
            id: `TC-S${testIndex}`,
            title: currentTest.title,
            description: currentTest.description || "",
            steps: currentTest.steps || [],
            expectedResult: currentTest.expectedResult || "",
            severity: "High" as const,
            riskExplanation: currentTest.riskExplanation || "",
            suggestedFix: currentTest.suggestedFix || ""
          });
          testIndex++;
        }

        currentTest = {
          title: line.replace(/^\d+\.\s*/, ''),
          steps: [],
          severity: "High" as const
        };
      } else if (line.startsWith('- Input:') && currentTest) {
        currentTest.steps = [line.replace('- Input:', '').trim()];
      } else if (line.startsWith('- Expected:') && currentTest) {
        currentTest.expectedResult = line.replace('- Expected:', '').trim();
        currentTest.description = `Security test: ${currentTest.title}`;
          currentTest.riskExplanation = `Potential security vulnerability: ${typeof currentTest.title === 'string' ? currentTest.title.toLowerCase() : ''}`;
        currentTest.suggestedFix = "Implement proper input validation and sanitization";
      }
    }

    // Add the last test
    if (currentTest && currentTest.title) {
      securityTests.push({
        id: `TC-S${testIndex}`,
        title: currentTest.title,
        description: currentTest.description || "",
        steps: currentTest.steps || [],
        expectedResult: currentTest.expectedResult || "",
        severity: "High" as const,
        riskExplanation: currentTest.riskExplanation || "",
        suggestedFix: currentTest.suggestedFix || ""
      });
    }

    if (securityTests.length > 0) {
      result.security = securityTests;
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}