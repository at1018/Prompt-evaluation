import { Plus, CheckCircle2, Sparkles, Loader2 } from "lucide-react";
import { GeneratedTestCasePayload, LLMProviderId, OutputValidationType, TestCase, StructuredTestCase } from "@/shared/types";
import { TestCaseItem } from "./TestCaseItem";
import { useTranslations } from "next-intl";
import { useState } from "react";

interface TestCasesSectionProps {
    testCases: TestCase[];
    addTestCase: () => void;
    updateTestCase: (id: string, field: keyof TestCase, value: string) => void;
    updateVariable: (id: string, key: string, value: string) => void;
    updateOutputValidation: (id: string, type: OutputValidationType, value?: string) => void;
    addConversationTurn: (id: string) => void;
    updateConversationTurn: (id: string, turnId: string, field: "role" | "content", value: string) => void;
    removeConversationTurn: (id: string, turnId: string) => void;
    removeTestCase: (id: string) => void;
    setTestCases: React.Dispatch<React.SetStateAction<TestCase[]>>;
    systemPrompt: string;
    userInputTemplate: string;
    providerId: LLMProviderId;
    modelId: string;
    onError?: (message: string) => void;
}

export function TestCasesSection({
    testCases,
    addTestCase,
    updateTestCase,
    updateVariable,
    updateOutputValidation,
    addConversationTurn,
    updateConversationTurn,
    removeConversationTurn,
    removeTestCase,
    setTestCases,
    systemPrompt,
    userInputTemplate,
    providerId,
    modelId,
    onError
}: TestCasesSectionProps) {
    const t = useTranslations("testCases");
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState<'functional' | 'security'>('functional');

    const handleAIGenerate = async () => {
        setIsGenerating(true);
        try {
            // Use the first test case as sample if available
            const sampleInput = testCases.length > 0 ? testCases[0].input : "general input";

            const response = await fetch("/api/generate-test-cases", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sampleInput, systemPrompt: systemPrompt || "", providerId, modelId }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(typeof data?.error === "string" ? data.error : "Failed to generate test cases");
            }

            console.log("API RESPONSE:", data);

            let functional: StructuredTestCase[] = [];
            let security: StructuredTestCase[] = [];

            if (data.functional || data.security) {
                // New format
                functional = data.functional || [];
                security = data.security || [];
            } else if (data.testCases) {
                if (Array.isArray(data.testCases)) {
                    // Old array format - treat as functional
                    functional = data.testCases.map(tc => ({
                        id: tc.id || crypto.randomUUID(),
                        title: tc.input || '',
                        description: '',
                        steps: [tc.input || ''],
                        expectedResult: tc.expectedOutput || '',
                        severity: 'Medium' as const,
                        riskExplanation: '',
                        suggestedFix: ''
                    }));
                } else if (data.testCases.functional) {
                    // Old object format
                    functional = data.testCases.functional || [];
                    security = data.testCases.security || [];
                }
            }

            console.log("FUNCTIONAL:", functional);
            console.log("SECURITY:", security);

            // Map functional test cases
            const functionalCases = functional.map((tc, index) => {
                const mappedObject = {
                    id: tc.id || `TC-${index + 1}`,

                    title: tc.title || "Untitled Test Case",

                    description:
                        tc.description ||
                        (tc.title ? `Test scenario: ${tc.title}` : "No description provided"),

                    steps:
                        Array.isArray(tc.steps)
                            ? tc.steps
                            : ["No steps provided"],

                    expectedResult:
                        tc.expectedResult || "No expected result",

                    severity:
                        tc.severity || "Medium",

                    riskExplanation:
                        tc.riskExplanation || "No risk provided",

                    suggestedFix:
                        tc.suggestedFix || "No fix provided",

                    // Keep compatibility with existing logic
                    input: tc.steps?.join(" ") || tc.title || "",
                    expectedOutput: tc.expectedResult || "",

                    type: tc.type || "functional",

                    variables: {}
                };

                console.log("FINAL UI OBJECT (functional):", mappedObject);
                return mappedObject;
            });

            // Map security test cases
            const securityCases = security.map((tc, index) => {
                const mappedObject = {
                    id: tc.id || `TC-${index + 1}`,

                    title: tc.title || "Untitled Test Case",

                    description:
                        tc.description ||
                        (tc.title ? `Test scenario: ${tc.title}` : "No description provided"),

                    steps:
                        Array.isArray(tc.steps)
                            ? tc.steps
                            : ["No steps provided"],

                    expectedResult:
                        tc.expectedResult || "No expected result",

                    severity:
                        tc.severity || "Medium",

                    riskExplanation:
                        tc.riskExplanation || "No risk provided",

                    suggestedFix:
                        tc.suggestedFix || "No fix provided",

                    // Keep compatibility with existing logic
                    input: tc.steps?.join(" ") || tc.title || "",
                    expectedOutput: tc.expectedResult || "",

                    type: tc.type || "security",

                    variables: {}
                };

                console.log("FINAL UI OBJECT (security):", mappedObject);
                return mappedObject;
            });

            // Merge both into test cases
            const newCases = [...functionalCases, ...securityCases];
            setTestCases([...testCases, ...newCases]);
        } catch (error) {
            console.error("Failed to generate test cases", error);
            onError?.(error instanceof Error ? error.message : "Failed to generate test cases");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="min-w-0 flex-1 space-y-8">
            <div className="bg-white/40 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-[2.5rem] backdrop-blur-xl shadow-2xl relative overflow-hidden group transition-all duration-500 min-h-[500px] h-full">
                <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-l from-blue-500 via-purple-500 to-transparent opacity-50" />
                
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 mb-10">
                    <div className="space-y-1">
                        <h2 className="text-xs font-black uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-500 flex items-center gap-3">
                            <CheckCircle2 size={16} className="text-blue-500" /> {t("scenarioLab")}
                        </h2>
                        <div className="flex items-center gap-2 mt-2">
                             <span className="text-sm font-black text-zinc-900 dark:text-zinc-100 italic">{t("activeSuite")}</span>
                             <span className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-3 py-0.5 rounded-full text-[10px] font-black shadow-lg">
                                {testCases.length} {t("cases")}
                            </span>
                        </div>
                    </div>

                    <div className="w-full xl:w-auto flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={handleAIGenerate}
                            disabled={isGenerating}
                            className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl disabled:opacity-50 group border border-zinc-800 dark:border-zinc-200"
                        >
                            {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-teal-500 group-hover:rotate-12 transition-transform" />}
                            {isGenerating ? t("synthesizing") : t("aiGenerateCases")}
                        </button>
                        <button
                            onClick={addTestCase}
                            className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all border border-zinc-200 dark:border-zinc-700 shadow-xl"
                        >
                            <Plus size={16} /> {t("addTestCase")}
                        </button>
                    </div>
                </div>

                {/* Tabs for Functional and Security */}
                <div className="flex border-b border-zinc-200 dark:border-zinc-700">
                    <button
                        onClick={() => setActiveTab('functional')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'functional'
                                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                                : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                    >
                        Functional ({testCases.filter(tc => tc.type === 'functional' || !tc.type).length})
                    </button>
                    <button
                        onClick={() => setActiveTab('security')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'security'
                                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                                : 'text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                    >
                        Security ({testCases.filter(tc => tc.type === 'security').length})
                    </button>
                </div>

                <div className="space-y-8 max-h-[800px] overflow-y-auto pr-4 custom-scrollbar pb-8">
                    {(() => {
                        const displayedTestCases = testCases.filter(tc =>
                            activeTab === 'functional' ? (tc.type === 'functional' || !tc.type) : tc.type === 'security'
                        );
                        return displayedTestCases.map((tc, index) => (
                            <div key={tc.id} className="animate-in fade-in slide-in-from-right-4 duration-500" style={{ animationDelay: `${index * 50}ms` }}>
                                <TestCaseItem
                                    tc={tc}
                                    index={index}
                                    updateTestCase={updateTestCase}
                                    updateVariable={updateVariable}
                                    updateOutputValidation={updateOutputValidation}
                                    addConversationTurn={addConversationTurn}
                                    updateConversationTurn={updateConversationTurn}
                                    removeConversationTurn={removeConversationTurn}
                                    removeTestCase={removeTestCase}
                                    systemPrompt={systemPrompt}
                                    userInputTemplate={userInputTemplate}
                                />
                            </div>
                        ));
                    })()}

                    {(() => {
                        const displayedTestCases = testCases.filter(tc =>
                            activeTab === 'functional' ? (tc.type === 'functional' || !tc.type) : tc.type === 'security'
                        );
                        return displayedTestCases.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-[2rem] opacity-40">
                                <Plus size={40} className="mb-4 text-zinc-400" />
                                <p className="text-sm font-black uppercase tracking-widest text-zinc-500">{t("suiteEmpty")}</p>
                            </div>
                        );
                    })()}
                </div>
            </div>
        </div>
    );
}
