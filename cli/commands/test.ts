import { evaluatePrompt } from '../../server/services/evaluation-service';
import { loadConfig } from '../utils/config';
import { formatResults } from '../utils/formatter';
import { EvaluationRequest } from '../../shared/types';

export async function testCommand(options: { config: string; verbose: boolean }) {
  try {
    const config = loadConfig(options.config);

    // Build EvaluationRequest from config
    const request: EvaluationRequest = {
      systemPrompt: config.prompt.system || '',
      userInput: config.prompt.user || '',
      testCases: config.testCases,
      batchSize: config.batchSize || 1,
      threshold: config.threshold || 0,
      modelId: config.model.id,
      providerId: config.model.provider,
      rubrics: config.rubrics || [],
    };

    console.log('Running Prompt Evaluation...\n');

    const results = await evaluatePrompt(request);

    const output = formatResults(results, config.threshold, options.verbose);
    console.log(output);

    // Check if any failed
    const hasFailure = results.some(result => result.status === 'fail');

    process.exit(hasFailure ? 1 : 0);
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : 'Unknown error');
    process.exit(1);
  }
}