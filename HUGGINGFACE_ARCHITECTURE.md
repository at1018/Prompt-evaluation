# Hugging Face Integration: Architecture Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        PROMITLY APPLICATION                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              MAIN EVALUATION PIPELINE                     │   │
│  │            (Production Code - UNCHANGED)                 │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │                                                           │   │
│  │  evaluatePrompt()                                        │   │
│  │      ↓                                                   │   │
│  │  callModel()                                             │   │
│  │      ↓                                                   │   │
│  │  getResponse() (via ai.ts)                              │   │
│  │      ↓                                                   │   │
│  │  provider-registry.ts                                   │   │
│  │      ├── OpenAI Provider                                │   │
│  │      ├── Google Provider                                │   │
│  │      ├── AWS Bedrock Provider                           │   │
│  │      └── Anthropic Provider                             │   │
│  │                                                           │   │
│  │  ✅ NO HUGGING FACE IN THIS PIPELINE                    │   │
│  │  ✅ NO FALLBACK LOGIC                                   │   │
│  │  ✅ UNCHANGED FROM PREVIOUS REFACTOR                    │   │
│  │                                                           │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │        TEMPORARY TESTING PROVIDER (ISOLATED)            │   │
│  │            (New Code - Easily Removable)                │   │
│  ├──────────────────────────────────────────────────────────┤   │
│  │                                                           │   │
│  │  POST /api/test-providers/huggingface                   │   │
│  │      ↓                                                   │   │
│  │  handler validates request                              │   │
│  │      ↓                                                   │   │
│  │  callHuggingFaceAPI()                                   │   │
│  │      ├── Validate API key                               │   │
│  │      ├── Fetch from Hugging Face API                    │   │
│  │      ├── Parse response                                 │   │
│  │      └── Return or throw error                          │   │
│  │      ↓                                                   │   │
│  │  return { success, provider, response }                 │   │
│  │                                                           │   │
│  │  ✅ COMPLETELY ISOLATED                                 │   │
│  │  ✅ INDEPENDENT ENDPOINT                                │   │
│  │  ✅ ZERO COUPLING TO MAIN PIPELINE                      │   │
│  │                                                           │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Main Pipeline (Unchanged)

```
Client Request (Evaluation)
    │
    ├─ provider = "openai"
    │      or "google"
    │      or "bedrock"
    │      or "anthropic"
    │
    ↓
evaluatePrompt()
    ├─ Input validation
    ├─ Provider selection
    ├─ Test case processing
    │
    ├─ For each test case:
    │   ├─ callModel()
    │   ├─ scoreResponse()
    │   ├─ getEmbedding()
    │   └─ finalizeResult()
    │
    ↓
Return EvaluationResult[]
    │
    ✅ Result contains scores, metrics, validation
    ✅ Hugging Face NOT called
    ✅ No provider switching
```

---

## Data Flow: Hugging Face Testing (Isolated)

```
Client Request (Testing)
    │
    ├─ endpoint: POST /api/test-providers/huggingface
    ├─ body: { prompt, model }
    │
    ↓
Validate Request
    ├─ prompt: string (required)
    ├─ model: string (optional, default: "gpt2")
    │
    ↓
callHuggingFaceAPI(prompt, model)
    ├─ Check HUGGINGFACE_API_KEY exists
    ├─ Build Hugging Face API request
    ├─ POST to https://router.huggingface.co/models/{model}
    ├─ Parse JSON response
    ├─ Extract generated_text or return raw JSON
    │
    ↓
Return { success, provider, response }
    │
    ✅ Isolated testing only
    ✅ Not part of evaluation pipeline
    ✅ Easy to disable/remove
```

---

## Modular Provider Execution Map

```
providerExecutionMap
│
├─ openai → ai.ts → provider-registry → OpenAI SDK
│   └─ (Production)
│
├─ google → ai.ts → provider-registry → Google SDK
│   └─ (Production)
│
├─ anthropic → ai.ts → provider-registry → Anthropic SDK
│   └─ (Production)
│
├─ bedrock → ai.ts → provider-registry → AWS SDK
│   └─ (Production)
│
└─ huggingface → callHuggingFaceAPI() → native fetch
    └─ (Temporary Testing)
    └─ (Isolated, Removable)
```

---

## File Structure: Modular Design

```
server/lib/
│
├── provider-registry.ts (UNCHANGED)
│   └── Handles: openai, google, anthropic, bedrock
│
├── provider-validation.ts (UNCHANGED)
│   └── Validates: standard providers
│
├── ai.ts (UNCHANGED)
│   └── Routes to: provider-registry
│
├── evaluator.ts (UNCHANGED)
│   └── Calls: getResponse(), getEmbedding()
│
└── providers/ (NEW - Modular)
    │
    ├── huggingface.ts (NEW)
    │   ├── callHuggingFaceAPI()
    │   └── huggingfaceConfig
    │   └─ ISOLATED - Can be deleted
    │
    └── execution.ts (NEW)
        ├── providerExecutionMap
        ├── getProviderExecutor()
        ├── executeProvider()
        └─ ISOLATED - Can be deleted


app/api/
│
├── evaluate/ (UNCHANGED)
│   └── Main evaluation pipeline
│
└── test-providers/ (NEW - Modular)
    │
    └── huggingface/ (NEW)
        └── route.ts
        └─ ISOLATED - Can be deleted
```

---

## Zero-Coupling Architecture

```
┌─────────────────────────────┐
│   Main Evaluation Pipeline  │
│                             │
│  ├─ provider-registry.ts   │
│  ├─ provider-validation.ts │
│  ├─ ai.ts                  │
│  ├─ evaluator.ts           │
│  └─ evaluation-service.ts  │
│                             │
│  ✅ Uses: openai, google,   │
│     anthropic, bedrock      │
│                             │
└─────────────────────────────┘
          ↕ (No connection)
          ✅ No imports
          ✅ No dependencies
          ✅ No coupling
          ✅ Independent
          ↓
┌─────────────────────────────┐
│   Hugging Face Testing      │
│                             │
│  ├─ huggingface.ts          │
│  ├─ execution.ts            │
│  └─ api/test-providers/     │
│                             │
│  ✅ Uses: Hugging Face API  │
│     (via native fetch)      │
│                             │
│  ✅ Isolated                │
│  ✅ Removable               │
│  ✅ No fallback             │
│                             │
└─────────────────────────────┘
```

---

## Error Handling Flow

### Main Pipeline (Unchanged)

```
try {
    evaluate with selected provider
} catch (error) {
    if (provider === "openai") {
        throw new Error(`OpenAI Error: ${error.message}`);
    }
    if (provider === "google") {
        throw new Error(`Google AI Error: ${error.message}`);
    }
    if (provider === "aws") {
        throw new Error(`AWS Bedrock Error: ${error.message}`);
    }
    if (provider === "anthropic") {
        throw new Error(`Anthropic Error: ${error.message}`);
    }
}
```

### Hugging Face Testing (Isolated)

```
try {
    callHuggingFaceAPI()
} catch (error) {
    throw new Error(`Hugging Face Error: ${error.message}`);
}
```

**Result:** Clear, provider-specific errors. No fallback. No confusion.

---

## Removal Scenario

### Before Removal

```
Server
├── server/lib/
│   ├── providers/
│   │   ├── huggingface.ts    ← Delete
│   │   └── execution.ts       ← Delete
│   ├── provider-registry.ts
│   └── ai.ts
│
├── app/api/
│   ├── test-providers/
│   │   └── huggingface/       ← Delete
│   └── evaluate/
│
└── .env.local
    ├── HUGGINGFACE_API_KEY=...  ← Remove
```

### After Removal

```
Server
├── server/lib/
│   ├── provider-registry.ts
│   └── ai.ts
│
├── app/api/
│   └── evaluate/
│
└── .env.local
    (HUGGINGFACE_API_KEY removed)
```

**Result:** Clean, production state. No traces of Hugging Face.

---

## Comparison: With & Without Fallback Logic

### ❌ Old Design (With Fallback)

```
if (provider === "openai") {
    try {
        call OpenAI
    } catch {
        // Silently fall back to AWS
        call AWS
    }
}
// User sees AWS error when they selected OpenAI ❌
```

### ✅ New Design (Strict Routing)

```
if (provider === "openai") {
    validateOpenAI()
    call OpenAI  // Only OpenAI, no fallback
}

if (provider === "bedrock") {
    validateAWS()
    call AWS     // Only AWS
}

if (provider === "huggingface") {
    validateHuggingFace()
    call HuggingFace  // Only HF, isolated
}
// User sees correct provider error ✅
```

---

## Request Routing

```
Client
│
├─ POST /api/evaluate
│   └─ Main evaluation pipeline
│       └─ Uses: provider-registry.ts
│           └─ Standard providers only
│
├─ POST /api/test-providers/huggingface
│   └─ Hugging Face testing (isolated)
│       └─ Uses: huggingface.ts
│           └─ Direct API call
│
└─ GET  /api/test-providers/huggingface
    └─ Configuration check (isolated)
        └─ Returns: { configured: true/false }
```

---

## Logging Output

### Main Pipeline

```
[Provider Validation] Validating provider: openai
[Provider Validation] OpenAI configuration is valid
[AI Response] Provider: openai, initiating text generation...
[AI Response] Provider: openai, generation completed successfully
[Evaluation Service] Test case case-123 completed successfully
```

### Hugging Face Testing

```
[Hugging Face] Calling model: gpt2
[Hugging Face] Response received successfully
[Hugging Face Test] Request completed successfully
```

**Result:** Clear logging, easy debugging, provider context visible.

---

## Summary Table

| Aspect | Main Pipeline | Hugging Face Testing |
|--------|---------------|---------------------|
| **Status** | Production | Temporary |
| **Integration** | Tight (via provider-registry) | Isolated (via dedicated endpoint) |
| **Coupling** | Low (strict routing) | Zero (independent) |
| **Removal** | Not applicable | Delete 3 files + env var |
| **Impact on production** | Core functionality | None |
| **Error handling** | Provider-specific | Provider-specific |
| **Fallback logic** | None | None |
| **Provider routing** | Explicit | Explicit |

---

**Architecture Status:** ✅ Clean, Modular, Production-Ready  
**Isolation Level:** ✅ Complete (Zero coupling)  
**Removal Complexity:** ✅ Minimal (5-10 minutes)
