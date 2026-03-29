# Hugging Face Integration: Quick Reference

## 📋 File Structure

```
✅ NEW - Isolated modules (can be deleted)
├── server/lib/providers/huggingface.ts     Main integration (isolated)
├── server/lib/providers/execution.ts       Provider execution map
├── app/api/test-providers/huggingface/route.ts  Testing endpoint
├── HUGGINGFACE_INTEGRATION.md              Full documentation
├── HUGGINGFACE_REMOVAL_GUIDE.md            Removal instructions
└── HUGGINGFACE_SUMMARY.md                  Implementation overview

✅ UNCHANGED - Production code (no modifications)
├── server/lib/provider-registry.ts         Standard providers
├── server/lib/provider-validation.ts       Standard validation
├── server/lib/ai.ts                        AI layer
└── server/services/evaluation-service.ts   Evaluation pipeline
```

---

## 🚀 Usage

### Test Configuration

```bash
# .env.local
HUGGINGFACE_API_KEY=hf_your_api_key_here
```

### API Endpoint: Test Hugging Face

**Endpoint:** `POST /api/test-providers/huggingface`

**Request:**
```bash
curl -X POST http://localhost:3000/api/test-providers/huggingface \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Hello world", "model": "gpt2"}'
```

**Response:**
```json
{
  "success": true,
  "provider": "huggingface",
  "model": "gpt2",
  "response": "Hello world is a classic first program..."
}
```

### Check Configuration

```bash
curl http://localhost:3000/api/test-providers/huggingface
```

---

## 🔧 Code Reference

### Call Hugging Face Directly

```typescript
import { callHuggingFaceAPI } from "@/server/lib/providers/huggingface";

const response = await callHuggingFaceAPI(
  "Write a poem about code",
  "gpt2"
);
```

### Use Provider Execution Map

```typescript
import { executeProvider } from "@/server/lib/providers/execution";

const response = await executeProvider(
  "huggingface",
  prompt,
  "gpt2"
);
```

### Check Provider Configuration

```typescript
import { isProviderConfigured } from "@/server/lib/providers/execution";

if (isProviderConfigured("huggingface")) {
  console.log("Hugging Face is ready!");
}
```

---

## ✅ Design Principles

| Principle | How It's Implemented |
|-----------|---------------------|
| **Modular** | Separate `huggingface.ts` file, independent modules |
| **Isolated** | No imports to/from other providers |
| **Removable** | Delete 3 files = complete removal |
| **Explicit** | No fallback, no automatic switching |
| **Type-Safe** | Full TypeScript, explicit errors |
| **Observable** | Debug logs with provider context |

---

## 📊 Modular Provider Execution Map

```typescript
const providerExecutionMap = {
    openai: async (...) => { /* prod */ },
    google: async (...) => { /* prod */ },
    anthropic: async (...) => { /* prod */ },
    bedrock: async (...) => { /* prod */ },
    
    // TEMPORARY
    huggingface: callHuggingFaceAPI, // Can be removed
};
```

**Benefit:** Providers are routed via map, not if/else chains. Easy to add/remove.

---

## 🧹 Removal Checklist

```bash
# 1. Delete files
rm server/lib/providers/huggingface.ts
rm server/lib/providers/execution.ts
rm -r app/api/test-providers/

# 2. Remove environment variable
# Remove HUGGINGFACE_API_KEY from .env.local

# 3. Verify no imports
grep -r "huggingface\|providers/execution" --include="*.ts" .

# 4. Test
npm run lint && npm run test && npm run dev
```

---

## 🔍 Error Handling

```typescript
// All errors wrapped with provider context
throw new Error(`Hugging Face Error: ${message}`);

// vs

throw new Error(`OpenAI Error: ${message}`);
throw new Error(`Google AI Error: ${message}`);
throw new Error(`AWS Bedrock Error: ${message}`);
```

---

## 📝 Debug Logs

```
[Hugging Face] Calling model: gpt2
[Hugging Face] Response received successfully
[Hugging Face Test] Request completed successfully

or

[Hugging Face] API call failed: HTTP 401: Invalid API key
[Hugging Face Test] Provider error: Hugging Face API Error: HTTP 401
```

---

## ⚠️ Important Notes

✅ **Hugging Face is separate from main evaluation pipeline**  
✅ **Standard providers (OpenAI, Google, AWS, Anthropic) are unchanged**  
✅ **No fallback logic between providers**  
✅ **Explicit provider selection only**  
✅ **Zero coupling to production code**  

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `HUGGINGFACE_INTEGRATION.md` | Full architecture & usage guide |
| `HUGGINGFACE_REMOVAL_GUIDE.md` | Step-by-step removal instructions |
| `HUGGINGFACE_SUMMARY.md` | Implementation overview |

---

## 🎯 Key Features

- ✅ Uses native fetch API (no external SDK)
- ✅ Handles array and JSON responses
- ✅ Configuration validation before execution
- ✅ Provider-specific error messages
- ✅ Comprehensive debug logging
- ✅ Completely isolated from production
- ✅ Easy removal (3 files)

---

## 🔗 Supported Models

Popular models for testing:
- `gpt2` — Classic small model
- `distilgpt2` — Lightweight variant
- `EleutherAI/gpt-j-6B` — Larger model
- `mistralai/Mistral-7B` — More capable

See [huggingface.co/models](https://huggingface.co/models) for more

---

**Status:** ✅ Ready  
**Type:** Temporary Testing  
**Impact:** Zero on production  
**Removal Time:** 5-10 minutes
