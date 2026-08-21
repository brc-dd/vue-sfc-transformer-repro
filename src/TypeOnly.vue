<script setup lang="ts">
import type { CSSProperties } from 'vue'

const style: CSSProperties = { color: 'red' }
</script>

<template>
  <div :style="style">styled</div>
</template>
