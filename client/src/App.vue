<script setup>
import { onMounted, ref } from 'vue'

const serverDown = ref(false)

onMounted(async () => {
  try {
    const response = await fetch('/api/health')
    serverDown.value = !response.ok
  } catch {
    serverDown.value = true
  }
})
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="brand">Research Library</RouterLink>
    <nav>
      <RouterLink to="/">Library</RouterLink>
      <RouterLink to="/import">Add videos</RouterLink>
      <RouterLink to="/settings">Settings</RouterLink>
    </nav>
  </header>
  <p v-if="serverDown" class="alert" role="alert">
    The local server is not responding. Start the app with <code>npm run dev</code>, then reload this page.
  </p>
  <main>
    <RouterView />
  </main>
</template>
