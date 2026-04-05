"use client";

import { Loader2, Sparkles, Plus, X } from "lucide-react";
import { useState } from "react";
import { useDashboardWorkspace } from "@/features/dashboard/providers/DashboardWorkspaceProvider";
import { SurfaceCard } from "@/shared/ui/SurfaceCard";

interface GeneratedTestCase {
    id: string;
    title: string;
    description: string;
    steps: string[];
    expectedResult: string;
    severity: "Low" | "Medium" | "High";
    riskExplanation: string;
    suggestedFix: string;
    type: 'functional' | 'security';
    // Legacy fields for backward compatibility
    input?: string;
    expected?: string;
    risk?: string;
    fix?: string;
}

interface GenerateTestCasesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function GenerateTestCasesModal({ isOpen, onClose }: GenerateTestCasesModalProps) {
    const { systemPrompt, userInput, testCases, setTestCases, pushToast, setSystemPrompt } = useDashboardWorkspace();

    // Form state
    const [count, setCount] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string>("");

    // Results state
    const [generatedCases, setGeneratedCases] = useState<GeneratedTestCase[]>([]);
    const [selectedCases, setSelectedCases] = useState<Set<number>>(new Set());
    const [activeTab, setActiveTab] = useState<'functional' | 'security'>('functional');

    // Error state
    const [error, setError] = useState<string | null>(null);

    const isGenerating = isLoading;
    const hasGenerated = generatedCases.length > 0;
    const functionalCases = generatedCases.filter(tc => tc.type === 'functional');
    const securityCases = generatedCases.filter(tc => tc.type === 'security');
    const currentCases = activeTab === 'functional' ? functionalCases : securityCases;

    /**
     * Handle Generate button click
     */
    const handleGenerate = async () => {
        if (isLoading) {
            return;
        }

        // Validate inputs
        if (testCases.length === 0) {
            setError("You need at least one example test case to generate more.");
            return;
        }

        if (!userInput.trim()) {
            setError("Please provide a task description in the user input field.");
            return;
        }

        setError(null);
        setIsLoading(true);
        setLoadingMessage("Generating test cases...");
        setGeneratedCases([]);
        setSelectedCases(new Set());
        setActiveTab('functional');

        let data: any = null;
        const MAX_RETRIES = 3;

        try {
            const sampleInput = systemPrompt || "";

            // Make parallel API calls for functional and security test cases independently
            setLoadingMessage("Generating test cases...");

            const [functionalRes, securityRes] = await Promise.all([
                fetch("/api/generate-test-cases", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        sampleInput,
                        systemPrompt: `${userInput} - Generate ONLY functional test cases`,
                        count,
                        includeSecurity: false,
                        examples: testCases.map((tc) => ({ input: tc.input, expected: tc.expectedOutput })),
                    }),
                }),

                fetch("/api/generate-test-cases", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        sampleInput,
                        systemPrompt: `${userInput} - Generate ONLY security test cases`,
                        count,
                        includeSecurity: true,
                        examples: testCases.map((tc) => ({ input: tc.input, expected: tc.expectedOutput })),
                    }),
                })
            ]);

            // Parse both responses independently
            const functionalData = await functionalRes.json();
            const securityData = await securityRes.json();

            console.log("FUNCTIONAL API RESPONSE:", functionalData);
            console.log("SECURITY API RESPONSE:", securityData);

            let functional = Array.isArray(functionalData?.functional)
                ? functionalData.functional
                : (functionalData?.testCases?.functional || functionalData?.data?.functional || []);

            let security = Array.isArray(securityData?.security)
                ? securityData.security
                : (securityData?.testCases?.security || securityData?.data?.security || []);

            console.log("FUNCTIONAL COUNT:", functional.length);
            console.log("SECURITY COUNT:", security.length);

            functional = Array.isArray(functional) ? functional : [];
            security = Array.isArray(security) ? security : [];

            const allCases = [...functional, ...security];

            if (!allCases.length) {
                console.warn("No test cases generated");
                setError("No test cases were generated. Please try again.");
                pushToast({
                    title: "No results",
                    message: "The model did not generate any test cases. Try adjusting your inputs.",
                    variant: "error",
                });
                return;
            }

            // Ensure arrays and add type field
            const processedFunctional = Array.isArray(functional) ? functional.map((tc: any) => ({
                ...tc,
                type: 'functional' as const,
                id: tc.id || `func-${Date.now()}-${Math.random()}`,
                title: tc.title || tc.input || "",
                description: tc.description || "",
                steps: Array.isArray(tc.steps) ? tc.steps : [],
                expectedResult: tc.expectedResult || tc.expected || "",
                severity: tc.severity || "Low",
                riskExplanation: tc.riskExplanation || tc.risk || "",
                suggestedFix: tc.suggestedFix || tc.fix || "",
            })) : [];

            const processedSecurity = Array.isArray(security) ? security.map((tc: any) => ({
                ...tc,
                type: 'security' as const,
                id: tc.id || `sec-${Date.now()}-${Math.random()}`,
                title: tc.title || tc.input || "",
                description: tc.description || "",
                steps: Array.isArray(tc.steps) ? tc.steps : [],
                expectedResult: tc.expectedResult || tc.expected || "",
                severity: tc.severity || "Low",
                riskExplanation: tc.riskExplanation || tc.risk || "",
                suggestedFix: tc.suggestedFix || tc.fix || "",
            })) : [];

            const finalCases = [...processedFunctional, ...processedSecurity];
            console.log("FINAL CASES:", finalCases);

            const validCases = finalCases.filter((tc: any) => tc.id && (tc.title || tc.input) && typeof tc.type === 'string');

            if (!validCases.length) {
                console.warn("No valid test cases after validation");
                setError("Generated test cases are invalid. Please try again.");
                pushToast({
                    title: "Invalid results",
                    message: "The generated test cases are malformed. Please try again.",
                    variant: "error",
                });
                return;
            }

            setGeneratedCases(validCases);
            setSelectedCases(new Set(validCases.map((_, i) => i)));

            pushToast({
                title: "Generated successfully",
                message: `Created ${validCases.length} test case${validCases.length === 1 ? "" : "s"} (${processedFunctional.length} functional, ${processedSecurity.length} security). Review and add them below.`,
                variant: "success",
            });
        } catch (err) {
            console.error("Generation error:", err);
            const message = err instanceof Error ? err.message : "Unknown error occurred";
            setError(message);
            pushToast({
                title: "Generation failed",
                message,
                variant: "error",
            });
        } finally {
            setIsLoading(false);
            setLoadingMessage("");
        }
    };

    /**
     * Handle Add Selected button click
     */
    const handleAddSelected = () => {
        const casesToAdd = Array.from(selectedCases)
            .sort()
            .map((index) => generatedCases[index]);

        if (casesToAdd.length === 0) {
            pushToast({
                title: "No selection",
                message: "Please select at least one test case to add.",
            });
            return;
        }

        // Create new test cases with defensive field mapping
        const newTestCases = casesToAdd.map((testCase, index) => {
            console.log("RAW TC:", testCase);

            const mappedObject = {
                id: testCase.id || `TC-${index + 1}`,

                // Core values
                input: testCase.input || testCase.title || "",
                expectedOutput: testCase.expectedOutput || testCase.expectedResult || "",

                // UI required fields
                title: testCase.title || testCase.input || "Untitled Test Case",
                description:
                    testCase.description ||
                    (testCase.input
                        ? `Test scenario: ${testCase.input}`
                        : "No description provided"),
                steps: Array.isArray(testCase.steps)
                    ? testCase.steps
                    : (typeof testCase.input === "string"
                        ? testCase.input
                            .split(".")
                            .map((s) => s.trim())
                            .filter(Boolean)
                        : ["No steps provided"]),
                expectedResult:
                    testCase.expectedResult ||
                    testCase.expectedOutput ||
                    "No expected result",
                severity: testCase.severity || "Medium",
                riskExplanation:
                    testCase.riskExplanation ||
                    "Potential issue if functionality does not behave as expected.",
                suggestedFix:
                    testCase.suggestedFix ||
                    "Investigate input handling and validation logic.",

                type: testCase.type || "functional",
                variables: {},
            };

            console.log("FINAL UI OBJECT:", mappedObject);
            return mappedObject;
        });

        // Add to workspace
        setTestCases((prev) => [...prev, ...newTestCases]);

        pushToast({
            title: "Added to workspace",
            message: `Added ${casesToAdd.length} test case${casesToAdd.length === 1 ? "" : "s"} to your workspace.`,
            variant: "success",
        });

        // Close and reset
        handleReset();
        onClose();
    };

    /**
     * Toggle case selection
     */
    const toggleSelection = (index: number) => {
        const newSelected = new Set(selectedCases);
        if (newSelected.has(index)) {
            newSelected.delete(index);
        } else {
            newSelected.add(index);
        }
        setSelectedCases(newSelected);
    };

    /**
     * Reset form and results
     */
    const handleReset = () => {
        setGeneratedCases([]);
        setSelectedCases(new Set());
        setError(null);
        setCount(10);
        setActiveTab('functional');
    };

    /**
     * Close modal and reset
     */
    const handleClose = () => {
        handleReset();
        onClose();
    };

    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl dark:bg-zinc-950">
                {/* Header */}
                <div className="sticky top-0 border-b border-zinc-200 bg-white/95 p-6 dark:border-zinc-800 dark:bg-zinc-950/95">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-full bg-orange-100 p-2 dark:bg-orange-950">
                                <Sparkles className="text-orange-600" size={20} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-zinc-900 dark:text-white">Generate Test Cases</h2>
                                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                                    Create diverse test cases using AI
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleClose}
                            className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                            <X size={20} className="text-zinc-500" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {!hasGenerated ? (
                        /* Form State */
                        <div className="space-y-6">
                            {/* Examples Summary */}
                            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
                                <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                    Task: {userInput ? userInput.substring(0, 60) + (userInput.length > 60 ? "..." : "") : "(No task description)"}
                                </p>
                                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                                    Using {testCases.length} example{testCases.length === 1 ? "" : "s"} to generate new cases
                                </p>
                            </div>

                            {/* Count Input */}
                            <div>
                                <label className="block text-sm font-bold text-zinc-900 dark:text-white">
                                    Number of test cases to generate
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={count}
                                    onChange={(e) => setCount(Math.max(1, Math.min(100, parseInt(e.target.value) || 20)))}
                                    disabled={isGenerating}
                                    className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 placeholder-zinc-400 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 disabled:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500"
                                />
                                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                    Enter a value between 1 and 100
                                </p>
                            </div>

                            {/* System Prompt */}
                            <div>
                                <label className="block text-sm font-bold text-zinc-900 dark:text-white">
                                    System Prompt
                                </label>
                                <textarea
                                    value={systemPrompt}
                                    onChange={(e) => setSystemPrompt(e.target.value)}
                                    className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-400/20 disabled:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-zinc-500 min-h-[100px] resize-none"
                                    placeholder="System prompt for AI generation..."
                                />
                                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                    This system prompt will be used to generate test cases
                                </p>
                            </div>

                            {/* Error */}
                            {error && (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                                    <p className="text-sm font-semibold text-red-700 dark:text-red-200">{error}</p>
                                </div>
                            )}

                            {/* Loading status */}
                            {loadingMessage && (
                                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
                                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-200">{loadingMessage}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <button
                                    onClick={handleGenerate}
                                    disabled={isGenerating || testCases.length === 0}
                                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 font-black text-white shadow-lg transition hover:translate-y-[-1px] disabled:opacity-60 dark:bg-orange-600"
                                >
                                    {isGenerating ? (
                                        <>
                                            <Loader2 className="animate-spin" size={16} />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles size={16} />
                                            Generate {count} Cases
                                        </>
                                    )}
                                </button>
                                <button
                                    onClick={handleClose}
                                    className="rounded-2xl border border-zinc-200 px-5 py-3 font-black text-zinc-700 transition hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Results State */
                        <div className="space-y-6">
                            {/* Results Header */}
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h3 className="font-black text-zinc-900 dark:text-white">
                                        Generated {generatedCases.length} test case{generatedCases.length === 1 ? "" : "s"}
                                    </h3>
                                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                                        Select cases to add to your workspace
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newSelected = new Set(selectedCases);
                                        currentCases.forEach((testCase) => {
                                            const globalIndex = generatedCases.findIndex(gc => gc === testCase);
                                            newSelected.add(globalIndex);
                                        });
                                        setSelectedCases(newSelected);
                                    }}
                                    className="text-sm font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400"
                                >
                                    Select All ({activeTab})
                                </button>
                            </div>

                            {/* Tabs */}
                            <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                                <button
                                    onClick={() => setActiveTab('functional')}
                                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition ${
                                        activeTab === 'functional'
                                            ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    Functional ({functionalCases.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab('security')}
                                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition ${
                                        activeTab === 'security'
                                            ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    Security ({securityCases.length})
                                </button>
                            </div>

                            {/* Results List */}
                            <div className="max-h-96 space-y-3 overflow-y-auto">
                                {currentCases.map((testCase, localIndex) => {
                                    const globalIndex = generatedCases.findIndex(gc => gc === testCase);
                                    return (
                                        <label
                                            key={globalIndex}
                                            className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 bg-white/50 p-4 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedCases.has(globalIndex)}
                                                onChange={() => toggleSelection(globalIndex)}
                                                className="mt-1 h-5 w-5 cursor-pointer rounded border-zinc-300 text-orange-500 dark:border-zinc-600"
                                            />
                                            <div className="min-w-0 flex-1">
                                                {/* Header: ID and Type */}
                                                <div className="flex items-center gap-2 mb-3">
                                                    <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
                                                        {testCase.id}
                                                    </span>
                                                    <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase">
                                                        {testCase.type}
                                                    </span>
                                                </div>

                                                {/* TOP SECTION: Structured Fields */}
                                                <div className="bg-white/60 dark:bg-zinc-800/40 rounded-lg p-3 space-y-2 mb-3">
                                                    {/* Title */}
                                                    <div>
                                                        <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Title</p>
                                                        <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                            {testCase.title || testCase.input || "Untitled Test Case"}
                                                        </p>
                                                    </div>

                                                    {/* Description */}
                                                    {testCase.description && (
                                                        <div>
                                                            <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Description</p>
                                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                                {testCase.description}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Steps */}
                                                    {Array.isArray(testCase.steps) && testCase.steps.length > 0 && (
                                                        <div>
                                                            <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Steps</p>
                                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                                {testCase.steps.length} step{testCase.steps.length !== 1 ? 's' : ''}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Expected Result */}
                                                    {testCase.expectedResult && (
                                                        <div>
                                                            <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Expected Result</p>
                                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                                {testCase.expectedResult}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Severity */}
                                                    <div>
                                                        <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Severity</p>
                                                        <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                                                            {testCase.severity || "Low"}
                                                        </p>
                                                    </div>

                                                    {/* Risk Explanation */}
                                                    {(testCase.riskExplanation || testCase.risk) && (
                                                        <div>
                                                            <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Risk</p>
                                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                                {testCase.riskExplanation || testCase.risk}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {/* Suggested Fix */}
                                                    {(testCase.suggestedFix || testCase.fix) && (
                                                        <div>
                                                            <p className="text-xs font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Suggested Fix</p>
                                                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                                                {testCase.suggestedFix || testCase.fix}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>

                            {/* Results Actions */}
                            <div className="flex gap-3">
                                <button
                                    onClick={handleAddSelected}
                                    disabled={selectedCases.size === 0}
                                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 font-black text-white shadow-lg transition hover:translate-y-[-1px] disabled:opacity-60 dark:bg-green-700"
                                >
                                    <Plus size={16} />
                                    Add {selectedCases.size > 0 ? selectedCases.size : 0} to Workspace
                                </button>
                                <button
                                    onClick={handleReset}
                                    className="rounded-2xl border border-zinc-200 px-5 py-3 font-black text-zinc-700 transition hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300"
                                >
                                    Generate More
                                </button>
                                <button
                                    onClick={handleClose}
                                    className="rounded-2xl border border-zinc-200 px-5 py-3 font-black text-zinc-700 transition hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
