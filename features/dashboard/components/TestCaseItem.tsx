"use client";

import React, { useState, useEffect, useMemo } from "react";
import { MessageSquarePlus, Trash2 } from "lucide-react";
import { OutputValidationType, TestCase } from "@/shared/types";
import { useTranslations } from "next-intl";
import { extractVariables } from "@/shared/lib/utils";

interface FormData {
    id: string;
    title: string;
    input: string;
    description: string;
    steps: string;
    expectedResult: string;
    severity: "Low" | "Medium" | "High";
    riskExplanation: string;
    suggestedFix: string;
}

interface TestCaseItemProps {
    tc: TestCase;
    index: number;
    updateTestCase: (id: string, field: keyof TestCase, value: string | string[]) => void;
    updateVariable: (id: string, key: string, value: string) => void;
    updateOutputValidation: (id: string, type: OutputValidationType, value?: string) => void;
    addConversationTurn: (id: string) => void;
    updateConversationTurn: (id: string, turnId: string, field: "role" | "content", value: string) => void;
    removeConversationTurn: (id: string, turnId: string) => void;
    removeTestCase: (id: string) => void;
    systemPrompt: string;
    userInputTemplate: string;
}

const mapTestCaseToForm = (testCase: TestCase): FormData => ({
    id: testCase.id || '',
    title: testCase.title || testCase.input || '',
    input: testCase.input || '',
    description: testCase.description || '',
    steps: Array.isArray(testCase.steps)
        ? testCase.steps.join('\n')
        : testCase.steps || '',
    expectedResult: testCase.expectedResult || testCase.expectedOutput || '',
    severity: testCase.severity || 'Low',
    riskExplanation: testCase.riskExplanation || testCase.risk || '',
    suggestedFix: testCase.suggestedFix || testCase.fix || ''
});

export const TestCaseItem = React.memo(({
    tc,
    index,
    updateTestCase,
    updateVariable,
    updateOutputValidation,
    addConversationTurn,
    updateConversationTurn,
    removeConversationTurn,
    removeTestCase,
    systemPrompt,
    userInputTemplate
}: TestCaseItemProps) => {
    const t = useTranslations("testCases");
    const validationType = tc.outputValidation?.type || "none";
    const requiresValidationValue = validationType === "contains" || validationType === "starts_with" || validationType === "regex";

    // Form state - initialize with mapping function
    const [formData, setFormData] = useState<FormData>(() => mapTestCaseToForm(tc));

    // Detect variables from both prompts
    const variables = Array.from(new Set([
        ...extractVariables(systemPrompt),
        ...extractVariables(userInputTemplate)
    ]));

    // Auto-fill form when test case changes
    useEffect(() => {
        if (!tc) return;

        console.log("UI RECEIVED:", tc);

        setFormData(mapTestCaseToForm(tc));
    }, [tc]);

    // Handle form field changes
    const handleFieldChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // Update the backend state
        if (field === 'steps') {
            updateTestCase(tc.id, 'steps', value.split('\n').filter(step => step.trim()));
        } else if (field === 'expectedResult') {
            updateTestCase(tc.id, 'expectedResult', value);
            updateTestCase(tc.id, 'expectedOutput', value); // Also update legacy field
        } else if (field === 'riskExplanation') {
            updateTestCase(tc.id, 'riskExplanation', value);
        } else if (field === 'suggestedFix') {
            updateTestCase(tc.id, 'suggestedFix', value);
        } else {
            updateTestCase(tc.id, field as keyof TestCase, value);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-3xl relative group bg-white/40 dark:bg-zinc-900/40 border border-zinc-200/50 dark:border-zinc-800/50 p-6 transition-all hover:bg-white/60 dark:hover:bg-zinc-900/60 shadow-lg">
            {/* Header Row */}
            <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl flex items-center justify-center text-xs font-black shadow-lg">
                        {index + 1}
                    </div>
                    <span className="text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-widest leading-none mt-1">
                        Test Case Suite
                    </span>
                </div>
                <button
                    onClick={() => removeTestCase(tc.id)}
                    className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                    title={t("remove")}
                >
                    <Trash2 size={16} />
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Inputs & Variables Column */}
                <div className="space-y-6">
                    {/* Standard Input (only if no variables or as a general context) */}
                    <div className="space-y-2">
                        <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Input Context</label>
                        <textarea
                            value={formData.input}
                            onChange={(e) => handleFieldChange('input', e.target.value)}
                            className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 min-h-[100px] text-sm transition-all resize-none shadow-inner"
                            placeholder="Enter test scenario..."
                        />
                    </div>

                    <div className="space-y-3 rounded-2xl border border-zinc-200/70 bg-white/70 p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/70">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider">Conversation Mode</label>
                                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                                    Add a transcript when this case should evaluate multi-turn behavior instead of a single prompt response.
                                </p>
                            </div>
                            <button
                                onClick={() => addConversationTurn(tc.id)}
                                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-zinc-700 transition hover:border-teal-400 hover:text-teal-600 dark:border-zinc-700 dark:text-zinc-300"
                            >
                                <MessageSquarePlus size={14} />
                                Add turn
                            </button>
                        </div>

                        {tc.conversation && tc.conversation.length > 0 ? (
                            <div className="space-y-3">
                                {tc.conversation.map((turn, turnIndex) => (
                                    <div key={turn.id} className="rounded-2xl border border-zinc-200 bg-white/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                                        <div className="mb-3 flex items-center justify-between gap-3">
                                            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">
                                                Turn {turnIndex + 1}
                                            </div>
                                            <button
                                                onClick={() => removeConversationTurn(tc.id, turn.id)}
                                                className="rounded-lg p-1 text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-500"
                                                title="Remove turn"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                        <div className="space-y-3">
                                            <select
                                                value={turn.role}
                                                onChange={(event) => updateConversationTurn(tc.id, turn.id, "role", event.target.value)}
                                                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition-all focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                            >
                                                <option value="user">User</option>
                                                <option value="assistant">Assistant</option>
                                                <option value="tool">Tool</option>
                                            </select>
                                            <textarea
                                                value={turn.content}
                                                onChange={(event) => updateConversationTurn(tc.id, turn.id, "content", event.target.value)}
                                                className="min-h-[84px] w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition-all focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                                placeholder="Turn content..."
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="rounded-xl border border-dashed border-zinc-200 px-3 py-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                                No multi-turn transcript yet. This test will run in single-turn mode until you add conversation turns.
                            </div>
                        )}
                    </div>

                    {/* Dynamic Variables Grid */}
                    {variables.length > 0 && (
                        <div className="space-y-3">
                            <label className="block text-[10px] uppercase font-black text-teal-500/80 tracking-wider ml-1">{`Variables ({"{{"}}{"}}"} detected)`}</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {variables.map(v => (
                                    <div key={v} className="space-y-1.5">
                                        <div className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 ml-1">{`{{${v}}}`}</div>
                                        <input
                                            type="text"
                                            value={tc.variables?.[v] || ""}
                                            onChange={(e) => updateVariable(tc.id, v, e.target.value)}
                                            className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all shadow-sm"
                                            placeholder={`Value for ${v}...`}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Expected Output Column */}
                <div className="space-y-2">
                    <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Expected Output</label>
                    <textarea
                        value={formData.expectedResult}
                        onChange={(e) => handleFieldChange('expectedResult', e.target.value)}
                        className="w-full h-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner"
                        placeholder="Expected behavior..."
                    />
                    <div className="space-y-3 rounded-2xl border border-zinc-200/70 bg-white/70 p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950/70">
                        <div className="space-y-1">
                            <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider">Structured Validation</label>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                Add a format rule when the model must return JSON or follow a strict pattern.
                            </p>
                        </div>
                        <select
                            value={validationType}
                            onChange={(e) => updateOutputValidation(tc.id, e.target.value as OutputValidationType, tc.outputValidation?.value)}
                            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition-all focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        >
                            <option value="none">No format validation</option>
                            <option value="json">Valid JSON</option>
                            <option value="contains">Must contain text</option>
                            <option value="starts_with">Must start with</option>
                            <option value="regex">Must match regex</option>
                        </select>
                        {requiresValidationValue && (
                            <input
                                type="text"
                                value={tc.outputValidation?.value || ""}
                                onChange={(e) => updateOutputValidation(tc.id, validationType, e.target.value)}
                                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 shadow-sm transition-all focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                                placeholder={
                                    validationType === "contains"
                                        ? "Required substring"
                                        : validationType === "starts_with"
                                            ? "Required prefix"
                                            : "Regex pattern"
                                }
                            />
                        )}
                    </div>
                </div>

                {/* Structured Test Case Details */}
                <div className="mt-6 space-y-4">
                    <div className="border-t border-zinc-200/50 pt-4 dark:border-zinc-800/50">
                        <h4 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-4">Structured Test Case Details</h4>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* ID */}
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Test Case ID</label>
                                <input
                                    type="text"
                                    value={formData.id}
                                    onChange={(e) => handleFieldChange('id', e.target.value)}
                                    className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all shadow-inner font-mono"
                                    placeholder="Unique test case identifier..."
                                />
                            </div>

                            {/* Title */}
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Test Case Title</label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => handleFieldChange('title', e.target.value)}
                                    className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all shadow-inner"
                                    placeholder="Brief test case title..."
                                />
                            </div>

                            {/* Severity */}
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Severity</label>
                                <select
                                    value={formData.severity}
                                    onChange={(e) => handleFieldChange('severity', e.target.value as "Low" | "Medium" | "High")}
                                    className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all shadow-inner"
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="space-y-2 mt-4">
                            <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Description</label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => handleFieldChange('description', e.target.value)}
                                className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner min-h-[80px]"
                                placeholder="Detailed description of the test case..."
                            />
                        </div>

                        {/* Steps */}
                        <div className="space-y-2 mt-4">
                            <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Test Steps</label>
                            <textarea
                                value={formData.steps}
                                onChange={(e) => handleFieldChange('steps', e.target.value)}
                                className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner min-h-[100px]"
                                placeholder={`Step 1: Do something
Step 2: Verify result
Step 3: Check outcome...`}
                            />
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                            {/* Expected Result */}
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Expected Result</label>
                                <textarea
                                    value={formData.expectedResult}
                                    onChange={(e) => handleFieldChange('expectedResult', e.target.value)}
                                    className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner min-h-[80px]"
                                    placeholder="What should happen..."
                                />
                            </div>

                            {/* Risk Explanation */}
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Risk Explanation</label>
                                <textarea
                                    value={formData.riskExplanation}
                                    onChange={(e) => handleFieldChange('riskExplanation', e.target.value)}
                                    className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner min-h-[80px]"
                                    placeholder="What could go wrong..."
                                />
                            </div>
                        </div>

                        {/* Suggested Fix */}
                        <div className="space-y-2 mt-4">
                            <label className="block text-[10px] uppercase font-black text-zinc-400 dark:text-zinc-500 tracking-wider ml-1">Suggested Fix</label>
                            <textarea
                                value={formData.suggestedFix}
                                onChange={(e) => handleFieldChange('suggestedFix', e.target.value)}
                                className="w-full bg-zinc-100/50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm transition-all resize-none shadow-inner min-h-[80px]"
                                placeholder="How to fix the issue..."
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});
