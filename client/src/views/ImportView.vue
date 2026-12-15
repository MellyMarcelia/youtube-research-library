<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../api.js'

const link = ref('')
const video = ref(null) // the video being reviewed
const loading = ref(false)
const error = ref('')
const projects = ref([])
const projectId = ref('') // the project chosen in the list
const added = ref(false)

async function loadProjects() {
  try {
    projects.value = await api('GET', '/projects')
  } catch (e) {
    error.value = e.message
  }
}

async function findVideo() {
  video.value = null
  error.value = ''
  added.value = false
  loading.value = true
  try {
    video.value = await api('POST', '/videos/lookup', { url: link.value.trim() })
  } catch (e) {
    error.value = e.message
  }
  loading.value = false
}

async function addToProject() {
  error.value = ''
  added.value = false
  try {
    await api('POST', `/projects/${projectId.value}/videos`, video.value)
    added.value = true
  } catch (e) {
    error.value = e.message
  }
}

// Turns 125 into "2 min 5 s"
function formatDuration(seconds) {
  if (!seconds) return 'Unknown'
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${seconds % 60} s`
}

onMounted(loadProjects)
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

      <form v-if="projects.length" @submit.prevent="addToProject">
        <label for="project">Project</label>
        <select id="project" v-model="projectId" required>
          <option value="" disabled>Choose a project</option>
          <option v-for="project in projects" :key="project.id" :value="project.id">{{ project.title }}</option>
        </select>
        <button class="primary">Add to project</button>
      </form>
      <p v-else>You need a project first. <RouterLink to="/">Create one in the library</RouterLink>.</p>
      <p v-if="added" role="status">Video added. <RouterLink to="/">Go to the library</RouterLink></p>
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

section form {
  margin: 1.25rem 0;
}

section p {
  margin: 0.25rem 0;
}
</style>
