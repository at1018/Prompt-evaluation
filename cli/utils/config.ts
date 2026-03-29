import { readFileSync } from 'fs';
import { resolve } from 'path';

export interface PromitlyConfig {
  prompt: {
    system: string;
    user: string;
  };
  testCases: Array<{
    id: string;
    input: string;
    expectedOutput: string;
    variables?: Record<string, string>;
    outputValidation?: {
      type: 'json' | 'prefix' | 'substring' | 'regex';
      value?: string;
    };
  }>;
  threshold: number;
  model: {
    id: string;
    provider: string;
  };
  batchSize?: number;
  rubrics?: Array<{
    name: string;
    description: string;
    criteria: Array<{
      description: string;
      weight: number;
    }>;
  }>;
}

export function loadConfig(configPath: string): PromitlyConfig {
  const fullPath = resolve(configPath);

  try {
    const data = readFileSync(fullPath, 'utf-8');
    const config: PromitlyConfig = JSON.parse(data);

    // Validate required fields
    if (!config.prompt?.system || !config.prompt?.user) {
      throw new Error('Config must include prompt.system and prompt.user');
    }

    if (!Array.isArray(config.testCases) || config.testCases.length === 0) {
      throw new Error('Config must include at least one test case');
    }

    if (typeof config.threshold !== 'number') {
      throw new Error('Config must include a numeric threshold');
    }

    if (!config.model?.id || !config.model?.provider) {
      throw new Error('Config must include model.id and model.provider');
    }

    return config;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to load config: ${error.message}`);
    }
    throw new Error('Failed to load config');
  }
}