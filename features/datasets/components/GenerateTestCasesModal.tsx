"use client";

import { Loader2, Sparkles, Plus, X } from "lucide-react";
import { useState } from "react";
import { useDashboardWorkspace } from "@/features/dashboard/providers/DashboardWorkspaceProvider";
import { SurfaceCard } from "@/shared/ui/SurfaceCard";

interface GeneratedTestCase {
    input: string;
    expected: string;
}

interface GenerateTestCasesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function GenerateTestCasesModal({ isOpen, onClose }: GenerateTestCasesModalProps) {
    const { systemPrompt, userInput, testCases, setTestCases, pushToast } = useDashboardWorkspace();

    // Form state
    const [count, setCount] = useState(10);
    const [isLoading, setIsLoading] = useState(false);

    // Results state
    const [generatedCases, setGeneratedCases] = useState<GeneratedTestCase[]>([]);
    const [selectedCases, setSelectedCases] = useState<Set<number>>(new Set());

    // Error state
    const [error, setError] = useState<string | null>(null);

    const isGenerating = isLoading;
    const hasGenerated = generatedCases.length > 0;

    /**
     * Handle Generate button click
     */
    const handleGenerate = async () => {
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
        setGeneratedCases([]);
        setSelectedCases(new Set());

        try {
            // Prepare examples from current test cases
            const examples = testCases.map((tc) => ({
                input: tc.input,
                expected: tc.expectedOutput,
            }));

            // Call API
            const response = await fetch("/api/generate-tests", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    prompt: userInput,
                    examples,
                    count,
                }),
            });

            if (!response.ok) {
                const errorData = (await response.json()) as { error?: string };
                throw new Error(errorData.error || `Failed with status ${response.status}`);
            }

            const result = (await response.json()) as { success: boolean; data: GeneratedTestCase[] };

            if (!result.success || !Array.isArray(result.data)) {
                throw new Error("Invalid response format from server");
            }

            if (result.data.length === 0) {
                setError("No test cases were generated. Please try again.");
                pushToast({
                    title: "No results",
                    message: "The model did not generate any test cases. Try adjusting your inputs.",
                    variant: "error",
                });
                return;
            }

            setGeneratedCases(result.data);
            // Auto-select all generated cases
            setSelectedCases(new Set(result.data.map((_, i) => i)));

            pushToast({
                title: "Generated successfully",
                message: `Created ${result.data.length} test case${result.data.length === 1 ? "" : "s"}. Review and add them below.`,
                variant: "success",
            });
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unknown error occurred";
            setError(message);
            pushToast({
                title: "Generation failed",
                message,
                variant: "error",
            });
        } finally {
            setIsLoading(false);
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

        // Create new test cases
        const newTestCases = casesToAdd.map((testCase, index) => ({
            id: `tc-${Date.now()}-${index}`,
            input: testCase.input,
            expectedOutput: testCase.expected,
            variables: {},
        }));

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

                            {/* Error */}
                            {error && (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                                    <p className="text-sm font-semibold text-red-700 dark:text-red-200">{error}</p>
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
                                    onClick={() => setSelectedCases(new Set(generatedCases.map((_, i) => i)))}
                                    className="text-sm font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400"
                                >
                                    Select All
                                </button>
                            </div>

                            {/* Results List */}
                            <div className="max-h-96 space-y-3 overflow-y-auto">
                                {generatedCases.map((testCase, index) => (
                                    <label
                                        key={index}
                                        className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 bg-white/50 p-4 transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedCases.has(index)}
                                            onChange={() => toggleSelection(index)}
                                            className="mt-1 h-5 w-5 cursor-pointer rounded border-zinc-300 text-orange-500 dark:border-zinc-600"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                                                {testCase.input}
                                            </p>
                                            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                                                Expected: {testCase.expected}
                                            </p>
                                        </div>
                                    </label>
                                ))}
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
