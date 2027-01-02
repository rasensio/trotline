import { configDefaults, defineConfig } from "vitest/config";

// Run only the TypeScript source tests. Without this, Vitest would also pick up
// the compiled copies under dist/, which cannot resolve their fixture paths.
export default defineConfig({
  test: {
    include: ["tools/src/**/*.test.ts", "evaluation/**/*.test.ts"],
    // The example source has a test of its own, which runs only in the copy that
    // adding-a-source-example.test.ts makes.
    exclude: [...configDefaults.exclude, "tools/src/__tests__/fixtures/**"],
    // The common limit for tests and their setup. A test may have a longer one of its own, as the
    // setup of new-source.test.ts has, but no shorter one. Long enough for a machine that is busy
    // with other work. A test that loops without waiting is stopped by tools/run-tests.mjs.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One process for each test file, so search-growth.ts can measure its processor time.
    pool: "forks",
  },
});
