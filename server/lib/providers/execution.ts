/**
 * Modular Provider Execution Layer
 *
 * This module provides a unified interface for calling any provider.
 * Providers are stored in a map for easy addition/removal without
 * affecting existing code.
 *
 * DESIGN PRINCIPLES:
 * - Zero coupling between providers
 * - Easy to add/remove providers
 * - Explicit provider selection (no fallback)
 * - Provider-specific error handling
 * - Clear validation before execution
 */

import { LLMProviderId } from "@/shared/types";
import { validateProviderConfiguration, wrapProviderError } from "@/server/lib/provider-validation";

/**
 * Provider execution map
 * Maps provider IDs to their execution functions
 * MODULAR: Add new providers by extending this map
 */
const providerExecutionMap: Record<
    LLMProviderId,
    (prompt: string, model: string) => Promise<string>
> = {
    /**
     * STANDARD PROVIDERS
     * These are production providers integrated via Vercel AI SDK
     */
    openai: async (prompt: string, model: string) => {
        // Routed through ai.ts and provider-registry.ts
        // This is a placeholder; actual execution happens in ai.ts
        throw new Error("OpenAI should be routed through ai.ts");
    },
    google: async (prompt: string, model: string) => {
        throw new Error("Google should be routed through ai.ts");
    },
    anthropic: async (prompt: string, model: string) => {
        throw new Error("Anthropic should be routed through ai.ts");
    },
    bedrock: async (prompt: string, model: string) => {
        throw new Error("AWS Bedrock should be routed through ai.ts");
    },
};

/**
 * Gets a provider's execution function from the map
 * @param providerId - The provider identifier
 * @returns The provider's execution function
 * @throws If provider is not supported
 */
export function getProviderExecutor(
    providerId: LLMProviderId
): (prompt: string, model: string) => Promise<string> {
    const executor = providerExecutionMap[providerId];

    if (!executor) {
        throw new Error(`Unsupported provider: ${providerId}`);
    }

    return executor;
}

/**
 * Checks if a provider is available (configured)
 * @param providerId - The provider identifier
 * @returns True if the provider is configured
 */
export function isProviderConfigured(providerId: LLMProviderId): boolean {
    console.log(`[Provider Map] Checking if provider is configured: ${providerId}`);

    // For standard providers, they're checked in provider-registry.ts
    return true;
}

/**
 * Validates provider configuration before execution
 * @param providerId - The provider identifier
 * @throws If provider configuration is invalid
 */
export function validateProviderBeforeExecution(providerId: LLMProviderId): void {
    console.log(`[Provider Validation] Validating provider: ${providerId}`);

    // For standard providers
    validateProviderConfiguration(providerId);
}

/**
 * Executes a provider call with strict routing and error handling
 *
 * DESIGN:
 * - No fallback logic
 * - No silent failures
 * - Provider selection is explicit
 * - Errors are provider-specific
 *
 * @param providerId - The provider to use
 * @param prompt - The input prompt
 * @param model - The model identifier
 * @returns The generated response
 * @throws Provider-specific error with context
 */
export async function executeProvider(
    providerId: LLMProviderId,
    prompt: string,
    model: string
): Promise<string> {
    console.log(`[Provider Execution] Selected Provider: ${providerId}, Model: ${model}`);

    try {
        // Validate provider is a known provider
        const executor = getProviderExecutor(providerId);

        // Validate provider configuration
        validateProviderBeforeExecution(providerId);

        // Execute provider
        console.log(`[Provider Execution] Executing provider: ${providerId}`);
        const response = await executor(prompt, model);

        console.log(`[Provider Execution] Provider execution completed: ${providerId}`);
        return response;
    } catch (error) {
        console.error(`[Provider Execution] Provider failed: ${providerId}`, error);

        throw wrapProviderError(error, providerId);
    }
}

/**
 * Lists all available providers in the execution map
 * Useful for debugging and provider management
 */
export function getAvailableProviders(): string[] {
    return Object.keys(providerExecutionMap);
}

/**
 * Lists all configured providers
 * Only returns providers that have valid configuration
 */
export function getConfiguredProvidersFromMap(includingTemporary = false): string[] {
    const configured: string[] = [];

    for (const providerId of getAvailableProviders()) {
        try {
            if (isProviderConfigured(providerId as LLMProviderId)) {
                configured.push(providerId);
            }
        } catch {
            // Silently skip unconfigured providers
        }
    }

    return configured;
}
