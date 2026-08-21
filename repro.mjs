import { readFileSync } from 'node:fs'
import { build } from 'rolldown'
import { vueSfcPlugin } from 'vue-sfc-transformer/rolldown'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'

await build({
  input: 'src/index.ts',
  plugins: [
    vueSfcPlugin({ srcDir: 'src', cwd: process.cwd(), tsconfig: './tsconfig.json' }),
  ],
  output: { dir: 'dist' },
})

for (const name of ['SilentDrop.vue', 'Parent.vue', 'TypeOnly.vue']) {
  const emitted = readFileSync(`dist/${name}`, 'utf8')
  console.log(`\n===== dist/${name} =====`)
  console.log(emitted)

  // What a consumer's build (vite / vue-loader / compiler-sfc) does with it:
  const { descriptor } = parse(emitted, { filename: name })
  try {
    const { bindings } = compileScript(descriptor, { id: 'repro' })
    console.log('compileScript OK, bindings:', bindings)
    const { code } = compileTemplate({
      source: descriptor.template.content,
      filename: name,
      id: 'repro',
      compilerOptions: { bindingMetadata: bindings },
    })
    const resolves = code.match(/resolveComponent\([^)]*\)/g)
    if (resolves) console.log('template falls back to runtime resolution:', resolves)
  } catch (error) {
    console.log('compileScript FAILED:', error.message.split('\n')[0])
  }
}
