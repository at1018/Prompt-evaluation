# Hugging Face Temporary Provider Integration

> **⚠️ TEMPORARY INTEGRATION FOR TESTING ONLY**  
> This Hugging Face provider is designed as a removable, modular testing integration. It has ZERO impact on production providers (OpenAI, Google, AWS Bedrock, Anthropic).

---

## Overview

The Hugging Face provider is a modular, isolated integration for testing and experimentation purposes. It uses the Hugging Face Inference API and native fetch (no SDK dependency).

**Key Characteristics:**
- ✅ Completely isolated from production providers
- ✅ Uses native fetch API (no vendor SDK)
- ✅ Can be removed with simple file deletion
- ✅ Explicit provider selection only (no fallback)
- ✅ Provider-specific error handling
- ✅ Comprehensive debug logging

---

## Architecture

### Modular Design

```
server/lib/providers/
├── huggingface.ts        ← Isolated Hugging Face implementation
└── execution.ts          ← Provider execution map (modular routing)

server/lib/
├── provider-registry.ts  ← Standard providers (unchanged, unaffected)
└── provider-validation.ts ← Standard validation (unchanged, unaffected)

app/api/test-providers/
└── huggingface/
    └── route.ts          ← Isolated testing endpoint (can be deleted)
```

### Execution Flow

```
POST /api/test-providers/huggingface
        ↓
    validate request
        ↓
    call callHuggingFaceAPI()
        ↓
    return response or error
        ↓
    (No integration with main evaluation pipeline)
```

**Important:** Hugging Face is NOT integrated into the main evaluation pipeline. It's only accessible via the dedicated testing endpoint.

---

## Setup & Configuration

### 1. Add Environment Variable

```bash
# .env.local
HUGGINGFACE_API_KEY=hf_your_api_key_here
```

Get your API key from [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)

### 2. Verify Configuration (Optional)

```bash
curl http://localhost:3000/api/test-providers/huggingface
```

Response if configured:
```json
{
  "provider": "huggingface",
  "configured": true,
  "message": "Hugging Face is configured and ready for testing"
}
```

---

## Usage

### Test Endpoint: POST `/api/test-providers/huggingface`

**Request:**
```json
{
  "prompt": "Write a haiku about programming",
  "model": "gpt2"
}
```

**Response (Success):**
```json
{
  "success": true,
  "provider": "huggingface",
  "model": "gpt2",
  "prompt": "Write a haiku about programming",
  "response": "Write a haiku about programming in Python\n...",
  "timestamp": "2026-03-27T10:30:00.000Z"
}
```

**Response (Error):**
```json
{
  "success": false,
  "provider": "huggingface",
  "error": "Hugging Face API Error: Model is loading",
  "hint": "Make sure HUGGINGFACE_API_KEY is set and the model ID is valid",
  "timestamp": "2026-03-27T10:30:00.000Z"
}
```

### Supported Models

Popular Hugging Face models for testing:
- `gpt2` — Classic small language model
- `distilgpt2` — Lightweight GPT2 variant
- `EleutherAI/gpt-j-6B` — Larger model
- `mistralai/Mistral-7B` — More capable model
- Any other valid Hugging Face model ID

---

## Code Structure

### Isolated Function: `callHuggingFaceAPI()`

**File:** `server/lib/providers/huggingface.ts`

```typescript
export async function callHuggingFaceAPI(prompt: string, model: string): Promise<string>
```

**Features:**
- Uses native `fetch()` (no SDK)
- Handles array responses
- Clear error messages
- Provider-specific error wrapping
- Debug logging

### Execution Map: `server/lib/providers/execution.ts`

```typescript
const providerExecutionMap = {
    openai: async (prompt, model) => { ... },
    google: async (prompt, model) => { ... },
    anthropic: async (prompt, model) => { ... },
    bedrock: async (prompt, model) => { ... },
    huggingface: callHuggingFaceAPI, // ← TEMPORARY
};
```

**Design Benefits:**
- ✅ Modular provider routing
- ✅ Easy to add/remove providers
- ✅ No tight coupling
- ✅ Clear execution flow

### Testing Endpoint

**File:** `app/api/test-providers/huggingface/route.ts`

```typescript
export async function POST(request: NextRequest) {
    // Isolated testing logic
    // Does NOT integrate with main evaluation
}

export async function GET() {
    // Configuration check endpoint
}
```

---

## Error Handling

### Provider-Specific Errors

All Hugging Face errors are wrapped with provider context:

```
Hugging Face Error: HTTP 401: Invalid API key
Hugging Face Error: Model is loading
Hugging Face Error: Rate limit exceeded
```

### Validation Errors

```
// Missing API key
Hugging Face API key is not configured. Set HUGGINGFACE_API_KEY environment variable.

// Invalid request
Invalid request. Required: prompt (string), optional: model (string)

// Parse error
Failed to parse request
```

---

## Modular Design Principles

### 1. Zero Coupling

- ✅ Hugging Face code has NO imports from other providers
- ✅ Other providers have NO imports from Hugging Face
- ✅ Main evaluation pipeline is completely unaffected
- ✅ Standard providers work exactly the same

### 2. Easy Removal

This integration is designed to be deletable in minutes:

```
Files to delete:
- server/lib/providers/huggingface.ts
- server/lib/providers/execution.ts (if not used by other code)
- app/api/test-providers/huggingface/route.ts
- HUGGINGFACE_API_KEY (remove from .env.local)
```

### 3. Explicit Selection

- ✅ Hugging Face only runs when explicitly selected
- ✅ No fallback logic
- ✅ No automatic provider switching
- ✅ Same strict routing as production providers

---

## Testing Checklist

Before deploying or removing:

- [ ] Verify Hugging Face endpoint works independently
- [ ] Verify standard providers (OpenAI, Google, AWS) still work
- [ ] Verify no integration with main evaluation pipeline
- [ ] Verify debug logs show provider context
- [ ] Verify error messages are provider-specific
- [ ] Test removal by deleting files and running tests

---

## Removal Steps

To completely remove Hugging Face integration:

### Step 1: Delete Source Files

```bash
rm server/lib/providers/huggingface.ts
rm server/lib/providers/execution.ts
rm -r app/api/test-providers/
```

### Step 2: Remove Environment Variable

```bash
# Remove HUGGINGFACE_API_KEY from .env.local
```

### Step 3: Verify No Imports

Check that these files don't import Hugging Face modules:
- `server/lib/ai.ts` ✅
- `server/lib/evaluator.ts` ✅
- `server/lib/provider-registry.ts` ✅
- `server/services/evaluation-service.ts` ✅

### Step 4: Run Tests

```bash
npm run test
npm run lint
```

All tests should pass with Hugging Face removed.

---

## Logging Output

### Configuration Check

```
[Hugging Face] Checking if provider is configured: true
[Provider Validation] Validating provider: huggingface
```

### Successful Request

```
[Hugging Face Test] Received test request
[Hugging Face Test] Testing provider with model: gpt2
[Hugging Face] Calling model: gpt2
[Hugging Face] Response received successfully
[Hugging Face Test] Request completed successfully
```

### Error During Execution

```
[Hugging Face Test] Testing provider with model: invalid-model
[Hugging Face] Calling model: invalid-model
[Hugging Face] API call failed: HTTP 404: Model not found
[Hugging Face Test] Provider error: Hugging Face API Error: HTTP 404: Model not found
```

---

## FAQ

**Q: Will Hugging Face affect my production evaluation pipeline?**  
A: No. Hugging Face is completely isolated and only accessible via the dedicated testing endpoint. The main evaluation pipeline uses only the standard providers (OpenAI, Google, AWS, Anthropic).

**Q: Can I use Hugging Face in my evaluation runs?**  
A: Currently, no. Hugging Face is only available via the testing endpoint. To integrate it into evaluations, you would need to add it to the main provider registry, which is out of scope for this temporary integration.

**Q: How do I know when the model is ready in Hugging Face?**  
A: Hugging Face will return an error like "Model is loading" if the model isn't ready. Wait a few seconds and retry.

**Q: What happens if I delete the Hugging Face files?**  
A: Nothing breaks. The rest of the system continues working exactly as before. This is by design.

**Q: Can I modify the Hugging Face implementation?**  
A: Yes, but remember this is temporary. Keep changes isolated to the `server/lib/providers/huggingface.ts` file.

---

## Notes for Developers

- This integration uses only **native Node.js APIs** (no external packages)
- Debug logs are prefixed with `[Hugging Face]` for easy filtering
- All Hugging Face-specific code is in `server/lib/providers/` directory
- The endpoint `/api/test-providers/` is intentionally separate from `/api/evaluate/`
- Error handling is provider-specific (no generic fallbacks)

---

**Status:** ✅ Ready for Testing  
**Stability:** ⚠️ Temporary (can be removed at any time)  
**Impact on Production:** None
