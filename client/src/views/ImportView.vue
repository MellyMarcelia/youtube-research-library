<script setup>
import { ref } from 'vue'
import { api } from '../api.js'

const link = ref('')
const video = ref(null) // the video being reviewed
const loading = ref(false)
const error = ref('')

async function findVideo() {
  video.value = null
  error.value = ''
  loading.value = true
  try {
    video.value = await api('POST', '/videos/lookup', { url: link.value.trim() })
  } catch (e) {
    error.value = e.message
  }
  loading.value = false
}

// Turns 125 into "2 min 5 s"
function formatDuration(seconds) {
  if (!seconds) return 'Unknown'
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${seconds % 60} s`
}
</script>

<template>
  <h1>Add videos</h1>

  <form @submit.prevent="findVideo">
    <label for="link">YouTube link</label>
    <input id="link" v-model="link" required placeholder="https://www.youtube.com/watch?v=..." />
    <button class="primary" :disabled="loading">Find video</button>
  </form>

  <p v-if="loading" role="status">Getting the video details. This takes about 10 seconds.</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <section v-if="video">
    <img :src="video.thumbnail_url" alt="" />
    <div>
      <h2>{{ video.title }}</h2>
      <p>Channel: {{ video.channel || 'Unknown' }}</p>
      <p>Length: {{ formatDuration(video.duration_seconds) }}</p>
      <p>Captions: {{ video.has_captions ? 'Available' : 'None' }}</p>
    </div>
  </section>
</template>

<style scoped>
form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

input {
  flex: 1 1 14rem;
}

section {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  margin-top: 2rem;
}

section div {
  flex: 1 1 16rem;
}

img {
  width: 20rem;
  max-width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 6px;
}

h2 {
  margin: 0 0 0.5rem;
  overflow-wrap: anywhere;
}

section p {
  margin: 0.25rem 0;
}
</style>
