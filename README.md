# vue-sfc-transformer rolldown plugin — TS transpile repro

Reproduces two bugs in `vue-sfc-transformer@0.2.5`'s rolldown plugin. Both come from
`transpileScript` (`src/plugins/rolldown.ts`) running the raw `<script setup>` block through
oxc (`transform` from `rolldown/utils`) with only `{ lang: 'ts' }`. The mkdist loader is not
affected — it passes `verbatimModuleSyntax: true` to esbuild.

```sh
npm install
npm run repro
```

The broken output is committed in [`dist/`](dist/) so it can be audited without running
anything — `npm run repro` regenerates it.

## Bug 1 — imports used only in the template are dropped

[`src/SilentDrop.vue`](src/SilentDrop.vue) imports `Child` and uses it only in the template.
oxc's default tsc-style elision sees no value reference in the script (it can't see the
template), so the emitted SFC loses the import:

```vue
<script setup>
import { ref } from "vue";
const count = ref(0);
</script>
```

The emitted SFC still compiles in the consumer's build — `<Child>` silently becomes
`resolveComponent("Child")`, a runtime "Failed to resolve component" warning, and a raw
`<child>` element in the DOM. No error at any build step.

Fix: pass `typescript: { onlyRemoveTypeImports: true }` (oxc's `verbatimModuleSyntax`
analogue) so only explicit `import type` is stripped.

## Bug 2 — synthesized trailing `export {}` makes `<script setup>` invalid

[`src/TypeOnly.vue`](src/TypeOnly.vue)'s only import is an explicit `import type`. Removing
it leaves no module syntax, so oxc appends `export {}` to preserve module-ness (standard tsc
semantics, wrong inside an SFC block):

```vue
<script setup>
const style = { color: "red" };
export {};
</script>
```

Every consumer build then hard-fails with
`[@vue/compiler-sfc] <script setup> cannot contain ES module exports.`

This is independent of bug 1's fix — `npm run repro:oxc` shows the `export {}` is synthesized
even with `onlyRemoveTypeImports: true`, so it needs its own handling (strip the trailing
synthesized `export {}`; a `<script setup>` block is never a module file).

[`src/Parent.vue`](src/Parent.vue) shows the degenerate case where both compound: a script
whose only statement is a template-only import emits literally `export {};`.

Versions: `vue-sfc-transformer@0.2.5`, `rolldown@1.2.5`, `vue@3.5.41`, `typescript@6.0.3`,
Node v26.7.0, macOS.
