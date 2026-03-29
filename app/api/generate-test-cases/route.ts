import { NextResponse } from 'next/server';
import { getGenerateTestCasesErrorStatus } from '@/server/services/api-errors';
import { parseGenerateTestCasesRequest } from '@/server/services/request-validation';
import { generateTestCases } from '@/server/services/test-case-generator-service';

export async function POST(req: Request) {
  try {
    const { sampleInput, systemPrompt, count, providerId, modelId, includeSecurity } = parseGenerateTestCasesRequest(await req.json());
    
    // Always inject default prompt if empty
    const defaultPrompt = "You are a helpful AI assistant that generates comprehensive test cases for software applications.";
    const effectiveSystemPrompt = systemPrompt.trim() || defaultPrompt;
    
    const testCases = await generateTestCases(effectiveSystemPrompt, sampleInput, count, { providerId, modelId }, includeSecurity);

    return NextResponse.json({ testCases });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate test cases';
    const status = getGenerateTestCasesErrorStatus(message);

    return NextResponse.json({ error: message }, { status });
  }
}
