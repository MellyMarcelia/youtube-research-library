<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../api.js'

const url = ref('')
const model = ref('')
const models = ref([]) // the models LM Studio has, after testing the connection
const connected = ref(false)
const saved = ref(false)
const error = ref('')

async function loadSettings() {
  try {
    const settings = await api('GET', '/settings')
    url.value = settings.lmstudio_url
    model.value = settings.model
    // Show the saved model in the list, even before testing the connection
    if (settings.model) models.value = [settings.model]
  } catch (e) {
    error.value = e.message
  }
}

async function testConnection() {
  error.value = ''
  connected.value = false
  try {
    models.value = await api('POST', '/settings/test', { lmstudio_url: url.value })
    connected.value = true
  } catch (e) {
    error.value = e.message
  }
}

async function saveSettings() {
  error.value = ''
  saved.value = false
  try {
    await api('PUT', '/settings', { lmstudio_url: url.value, model: model.value })
    saved.value = true
  } catch (e) {
    error.value = e.message
  }
}

onMounted(loadSettings)
</script>

<template>
  <h1>Settings</h1>

  <form @submit.prevent="saveSettings">
    <h2>LM Studio</h2>
    <p class="hint">
      The speaking notes are written by a model on your own computer, in LM Studio. Open LM Studio, go to the
      Developer tab and start the server. Then test the connection here.
    </p>

    <label for="url">Server address</label>
    <div class="row">
      <input id="url" v-model="url" required />
      <button type="button" @click="testConnection">Test connection</button>
    </div>
    <p v-if="connected" role="status">Connected. LM Studio has {{ models.length }} models.</p>

    <label for="model">Model</label>
    <select id="model" v-model="model" required>
      <option value="" disabled>Choose a model</option>
      <option v-for="name in models" :key="name" :value="name">{{ name }}</option>
    </select>
    <p class="hint">A smaller model is faster. A bigger one writes better notes but needs more memory.</p>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="saved" role="status">Settings saved.</p>
    <button class="primary">Save settings</button>
  </form>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  max-width: 36rem;
}

h2 {
  margin: 0;
}

label {
  margin-top: 1rem;
  font-weight: 600;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  width: 100%;
}

.row input {
  flex: 1 1 14rem;
}

select {
  max-width: 100%;
}

p {
  margin: 0;
}

.hint {
  color: var(--muted);
}
</style>
