import { EvaluationResult } from '../../shared/types';

export function formatResults(results: EvaluationResult[], threshold: number, verbose: boolean): string {
  let output = '';

  results.forEach(result => {
    const testCase = result.testCaseId;
    const score = Math.round(result.overallScore);
    const status = result.status === 'pass' ? '✅' : '❌';
    output += `${testCase} → Score: ${score}% ${status}\n`;

    if (verbose) {
      output += `  Similarity: ${Math.round(result.similarity)}%\n`;
      output += `  Semantic Score: ${Math.round(result.semanticScore)}%\n`;
      output += `  Latency: ${result.metrics.latencyMs}ms\n`;
      output += `  Tokens: ${result.metrics.tokens.total}\n`;
      output += `  Cost: $${result.metrics.costUsd.toFixed(4)}\n\n`;
    }
  });

  // Calculate overall score
  const overallScore = results.reduce((sum, r) => sum + r.overallScore, 0) / results.length;
  const overallRounded = Math.round(overallScore);

  output += `\nOverall Score: ${overallRounded}%\n`;
  output += `Threshold: ${threshold}%\n\n`;

  const passed = results.every(r => r.status === 'pass');
  output += passed ? '✅ All tests passed' : '❌ Build failed';

  return output;
}