import { generateText } from 'ai';
import { getModel } from '@/server/lib/ai';

export async function generateSecurityTests(prompt: string): Promise<string> {
    const securityPrompt = `
You are a cybersecurity expert and QA engineer specializing in application security testing.

Given the following feature description or system prompt, generate comprehensive security test cases that would identify potential vulnerabilities.

Focus on these security areas:
1. SQL Injection - Test for database query manipulation
2. XSS (Cross-Site Scripting) - Test for script injection in outputs
3. Authentication bypass - Test for unauthorized access
4. Authorization issues - Test for privilege escalation
5. Rate limiting abuse - Test for DoS through excessive requests
6. Sensitive data exposure - Test for information leakage
7. Input validation bypass - Test for malformed input handling
8. Session management - Test for session fixation or hijacking

FEATURE DESCRIPTION:
"${prompt}"

Generate 5-8 specific test cases, each with:
- Test case name
- Description of what it tests
- Input to try
- Expected security behavior (what should happen to prevent the vulnerability)

Format as a clear, readable list. Focus on practical, actionable test cases that a developer could implement.
`;

    // Use Google provider for security analysis
    const model = getModel({ providerId: 'google', modelId: 'gemini-1.5-flash' });

    const result = await generateText({
        model,
        prompt: securityPrompt,
        temperature: 0.2, // Lower temperature for more focused security analysis
    });

    return result.text;
}