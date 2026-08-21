// Is the synthesized `export {}` independent of the elision mode?
import { transform } from 'rolldown/utils'

const script = `import type { CSSProperties } from 'vue'\n\nconst style: CSSProperties = { color: 'red' }\n`

for (const typescript of [undefined, { onlyRemoveTypeImports: true }]) {
  const result = await transform('__sfc.ts', script, { lang: 'ts', sourcemap: false, typescript })
  console.log(`--- typescript: ${JSON.stringify(typescript)} ---`)
  console.log(result.code)
}
