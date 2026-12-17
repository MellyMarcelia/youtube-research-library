<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api.js'
import { formatDuration } from '../format.js'

const route = useRoute() // gives access to the id in the page address
const project = ref(null)
const error = ref('')

async function loadProject() {
  try {
    project.value = await api('GET', `/projects/${route.params.id}`)
  } catch (e) {
    error.value = e.message
  }
}

onMounted(loadProject)
</script>

<template>
  <p><RouterLink to="/">Back to library</RouterLink></p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <template v-if="project">
    <h1>{{ project.title }}</h1>

    <ul v-if="project.videos.length">
      <li v-for="video in project.videos" :key="video.id">
        <img :src="`https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`" alt="" />
        <div>
          <h2><RouterLink :to="`/videos/${video.id}`">{{ video.title }}</RouterLink></h2>
          <p>{{ video.channel || 'Unknown channel' }}</p>
          <p>Length: {{ formatDuration(video.duration_seconds) }}</p>
        </div>
      </li>
    </ul>
    <p v-else>No videos in this project yet.</p>

    <p><RouterLink to="/import">Add a video</RouterLink></p>
  </template>
</template>

<style scoped>
h1,
h2 {
  overflow-wrap: anywhere;
}

ul {
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  padding: 1rem 0;
  border-bottom: 1px solid var(--line);
}

li div {
  flex: 1 1 14rem;
}

li h2 {
  margin: 0;
  font-size: 1.1rem;
}

li p {
  margin: 0;
  color: var(--muted);
}

img {
  width: 10rem;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 6px;
}
</style>
