import { NextResponse } from 'next/server';
import { getEvaluationErrorStatus } from '@/server/services/api-errors';
import { parseEvaluationRequest } from '@/server/services/request-validation';
import { evaluatePrompt } from '@/server/services/evaluation-service';

export async function POST(req: Request) {
    try {
        const rawBody = await req.json();
        
        // DEBUG: Log raw input from frontend
        console.log("🚨 DEBUG INPUT FROM FRONTEND:", {
            providerFromUI: rawBody.providerId,
            model: rawBody.modelId,
            prompt: rawBody.systemPrompt?.substring(0, 50),
        });

        const body = parseEvaluationRequest(rawBody);
        
        // DEBUG: Log after parsing
        console.log("🔥 DEBUG AFTER PARSING:", {
            providerId: body.providerId,
            modelId: body.modelId,
        });

        const results = await evaluatePrompt(body);

        return NextResponse.json(results);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Evaluation failed';
        const status = getEvaluationErrorStatus(message);

        return NextResponse.json({ error: message }, { status });
    }
}
