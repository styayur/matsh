import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath,['node_modules/vitest/vitest.mjs','run','tests/benchmarks.test.ts','tests/cognition.test.ts','tests/abstraction.test.ts','tests/synthesis.test.ts'],{stdio:'inherit',env:{...process.env,VC_BENCH:'1'}});
process.exitCode = result.status ?? 1;
