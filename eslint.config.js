import { base, tests, typed } from '@jasonsdevspace/config/eslint';
import { defineConfig } from 'eslint/config';

/*
 * The house's presets from @jasonsdevspace/config, which every project repository takes. The only
 * code here is the README's tests, read through the root tsconfig.
 */
export default defineConfig(
    ...base(),
    ...typed({ tsconfigRootDir: import.meta.dirname }),
    ...tests()
);
