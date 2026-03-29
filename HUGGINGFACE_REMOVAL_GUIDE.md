# Hugging Face Integration: Removal Guide

> This guide explains how to cleanly remove the temporary Hugging Face integration from Promitly.

---

## Quick Removal (5 minutes)

Follow these steps to completely remove the Hugging Face provider:

### Step 1: Delete Source Files

Delete these files:
```
server/lib/providers/huggingface.ts
server/lib/providers/execution.ts
app/api/test-providers/huggingface/route.ts
```

**Via Terminal:**
```bash
rm server/lib/providers/huggingface.ts
rm server/lib/providers/execution.ts
rm -r app/api/test-providers/
```

### Step 2: Remove Environment Variable

Edit `.env.local` and remove this line:
```bash
HUGGINGFACE_API_KEY=hf_...
```

### Step 3: Verify No Broken Imports

Search your codebase for any imports of the deleted modules:

```bash
grep -r "huggingface" --include="*.ts" --include="*.tsx" src/
grep -r "providers/execution" --include="*.ts" --include="*.tsx" src/
grep -r "test-providers" --include="*.ts" --include="*.tsx" src/
```

Expected result: **No matches** (if there are any, update the files that import these modules)

### Step 4: Run Tests & Lint

```bash
npm run lint
npm run test
```

Expected result: **All tests pass, no lint errors**

### Step 5: Verify Application

Start the application:
```bash
npm run dev
```

**Verify:**
- ✅ Application starts without errors
- ✅ OpenAI provider works
- ✅ Google provider works
- ✅ AWS Bedrock provider works
- ✅ Anthropic provider works
- ✅ Evaluation pipeline works normally

---

## Files That Should **NOT** be Affected

These files should work exactly the same after removal:

- `server/lib/provider-registry.ts` — ✅ No changes needed
- `server/lib/provider-validation.ts` — ✅ No changes needed
- `server/lib/ai.ts` — ✅ No changes needed
- `server/lib/evaluator.ts` — ✅ No changes needed
- `server/services/evaluation-service.ts` — ✅ No changes needed
- Main evaluation pipeline — ✅ Completely unaffected

**Why?** The Hugging Face integration was designed as a modular, isolated addition with zero coupling to production code.

---

## Before & After Checklist

### Before Removal

- [ ] Hugging Face endpoint (`/api/test-providers/huggingface`) exists
- [ ] Hugging Face provider can be tested independently
- [ ] Main evaluation pipeline works with standard providers
- [ ] No other code depends on Hugging Face modules

### After Removal

- [ ] No Hugging Face source files exist ✅
- [ ] No broken imports in codebase ✅
- [ ] All tests pass ✅
- [ ] No lint errors ✅
- [ ] Application starts without errors ✅
- [ ] All standard providers work normally ✅
- [ ] Evaluation pipeline works as before ✅
- [ ] No debug logs mention Hugging Face ✅

---

## Troubleshooting

### Issue: TypeScript errors after deletion

**Solution:** 
```bash
npm run build
```

If errors persist, search for `huggingface` imports:
```bash
grep -r "huggingface\|providers/execution\|test-providers" --include="*.ts" --include="*.tsx" .
```

### Issue: Tests fail after deletion

**Solution:**
```bash
npm run test
```

The tests should pass because Hugging Face was isolated. If tests fail:
1. Check if any test file imports Hugging Face modules
2. Update those test files to remove Hugging Face imports
3. Re-run tests

### Issue: Application won't start

**Solution:**
1. Check server logs for import errors
2. Verify all Hugging Face files are deleted
3. Run `npm run lint` to catch any remaining references
4. Restart with `npm run dev`

---

## Files Deleted Summary

| File | Purpose | Location |
|------|---------|----------|
| huggingface.ts | Hugging Face API integration | `server/lib/providers/` |
| execution.ts | Modular provider execution map | `server/lib/providers/` |
| huggingface/route.ts | Testing endpoint | `app/api/test-providers/` |

---

## Code Impact Summary

| Component | Status |
|-----------|--------|
| Provider Registry | ✅ Unchanged |
| Provider Validation | ✅ Unchanged |
| AI Layer | ✅ Unchanged |
| Evaluator | ✅ Unchanged |
| Evaluation Service | ✅ Unchanged |
| Standard Providers | ✅ Unchanged |
| Main Evaluation Pipeline | ✅ Unchanged |

---

## Verification Script

Copy and run this script to verify removal:

```bash
#!/bin/bash

echo "Checking for Hugging Face files..."
if [ -f "server/lib/providers/huggingface.ts" ]; then
    echo "❌ huggingface.ts still exists"
else
    echo "✅ huggingface.ts deleted"
fi

if [ -f "server/lib/providers/execution.ts" ]; then
    echo "❌ execution.ts still exists"
else
    echo "✅ execution.ts deleted"
fi

if [ -d "app/api/test-providers/huggingface" ]; then
    echo "❌ test-providers/huggingface still exists"
else
    echo "✅ test-providers/huggingface deleted"
fi

echo ""
echo "Checking for Hugging Face imports..."
HF_REFS=$(grep -r "huggingface\|providers/execution\|test-providers" --include="*.ts" --include="*.tsx" . 2>/dev/null | grep -v node_modules | wc -l)

if [ "$HF_REFS" -gt 0 ]; then
    echo "❌ Found $HF_REFS references to Hugging Face"
    grep -r "huggingface\|providers/execution\|test-providers" --include="*.ts" --include="*.tsx" . 2>/dev/null | grep -v node_modules
else
    echo "✅ No references to Hugging Face found"
fi

echo ""
echo "Running linter..."
npm run lint > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Lint passed"
else
    echo "❌ Lint failed"
fi

echo ""
echo "✅ Removal verification complete!"
```

---

## Frequently Asked Questions

**Q: What happens if I delete the files but forget the environment variable?**  
A: The `HUGGINGFACE_API_KEY` will sit unused in `.env.local`. It won't cause any issues, just delete it for cleanliness.

**Q: Can I remove just one of the files?**  
A: No, remove all three:
- `huggingface.ts`
- `execution.ts`
- `huggingface/route.ts`

Removing only some files will cause import/runtime errors.

**Q: Will this affect my saved evaluation data?**  
A: No. Hugging Face was never integrated into the main evaluation pipeline, so removal won't affect any saved results.

**Q: How do I know removal was successful?**  
A: The application starts without errors, all tests pass, and no lint warnings appear.

---

**Estimated Time:** 5-10 minutes  
**Difficulty:** Easy  
**Risk Level:** Very Low (fully isolated feature)
