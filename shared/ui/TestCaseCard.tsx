import { TestCaseData } from "./TestCaseTabs";

interface TestCaseCardProps {
  testCase: TestCaseData;
}

export function TestCaseCard({ testCase }: TestCaseCardProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-700 dark:bg-zinc-800/50">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Test Case ID: {testCase.id}
          </h4>
          <h5 className="mt-1 text-base font-semibold text-zinc-800 dark:text-zinc-200">
            {testCase.title}
          </h5>
        </div>
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getSeverityColor(testCase.severity)}`}>
          {testCase.severity}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Description
          </h6>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
            {testCase.description}
          </p>
        </div>

        <div>
          <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Steps to Execute
          </h6>
          <ol className="mt-1 list-decimal list-inside space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
            {testCase.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>

        <div>
          <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Expected Result
          </h6>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
            {testCase.expectedResult}
          </p>
        </div>

        <div>
          <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Risk Explanation
          </h6>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
            {testCase.riskExplanation}
          </p>
        </div>

        <div>
          <h6 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Suggested Fix
          </h6>
          <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
            {testCase.suggestedFix}
          </p>
        </div>
      </div>
    </div>
  );
}