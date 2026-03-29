import { LLMProviderId } from "@/shared/types";

/**
 * Validates provider configuration before attempting to use it.
 * Throws explicit, provider-specific errors if configuration is missing.
 */
export function validateProviderConfiguration(providerId: LLMProviderId): void {
    console.log(`[Provider Validation] Validating provider: ${providerId}`);

    switch (providerId) {
        case "openai":
            if (!process.env.OPENAI_API_KEY) {
                throw new Error("OpenAI API key is not configured. Set OPENAI_API_KEY environment variable.");
            }
            console.log("[Provider Validation] OpenAI configuration is valid");
            break;

        case "google":
            if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
                throw new Error("Google API key is not configured. Set GOOGLE_GENERATIVE_AI_API_KEY environment variable.");
            }
            console.log("[Provider Validation] Google configuration is valid");
            break;

        case "anthropic":
            if (!process.env.ANTHROPIC_API_KEY) {
                throw new Error("Anthropic API key is not configured. Set ANTHROPIC_API_KEY environment variable.");
            }
            console.log("[Provider Validation] Anthropic configuration is valid");
            break;

        case "bedrock":
            if (!process.env.AWS_REGION && !process.env.AWS_DEFAULT_REGION) {
                throw new Error("AWS configuration is missing. Set AWS_REGION or AWS_DEFAULT_REGION environment variable.");
            }
            console.log("[Provider Validation] AWS Bedrock configuration is valid");
            break;

        default:
            throw new Error(`Unsupported provider: ${providerId}`);
    }
}

/**
 * Wraps provider calls with strict error handling.
 * Converts generic errors into provider-specific error messages.
 */
export function wrapProviderError(error: unknown, providerId: LLMProviderId): Error {
    const baseMessage = error instanceof Error ? error.message : String(error);

    switch (providerId) {
        case "openai":
            return new Error(`OpenAI Error: ${baseMessage}`);
        case "google":
            return new Error(`Google AI Error: ${baseMessage}`);
        case "anthropic":
            return new Error(`Anthropic Error: ${baseMessage}`);
        case "bedrock":
            return new Error(`AWS Bedrock Error: ${baseMessage}`);
        default:
            return new Error(`Provider Error (${providerId}): ${baseMessage}`);
    }
}

/**
 * Gets the display name for a provider.
 */
export function getProviderDisplayName(providerId: LLMProviderId): string {
    const names: Record<LLMProviderId, string> = {
        openai: "OpenAI",
        google: "Google",
        anthropic: "Anthropic",
        bedrock: "AWS Bedrock",
    };
    return names[providerId] || providerId;
}
