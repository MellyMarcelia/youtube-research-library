<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api.js'
import { formatTime } from '../format.js'

const route = useRoute()
const video = ref(null)
const loading = ref(false)
const error = ref('')
const saved = ref(false)
const startAt = ref(null) // the second the player should start at
const jumps = ref(0) // how many times the user clicked a line

// The address of the YouTube player. It updates by itself when startAt changes.
const playerUrl = computed(() => {
  const url = `https://www.youtube.com/embed/${video.value.youtube_id}`
  if (startAt.value === null) return url
  return `${url}?start=${startAt.value}&autoplay=1`
})

async function loadVideo() {
  try {
    video.value = await api('GET', `/videos/${route.params.id}`)
  } catch (e) {
    error.value = e.message
  }
}

async function getTranscript() {
  error.value = ''
  loading.value = true
  try {
    await api('POST', `/videos/${route.params.id}/transcript`)
    await loadVideo()
  } catch (e) {
    error.value = e.message
  }
  loading.value = false
}

// Runs when the user leaves a line they changed
async function saveLine(segment) {
  error.value = ''
  saved.value = false
  try {
    await api('PATCH', `/videos/${video.value.id}/transcript/${segment.id}`, { text: segment.text })
    saved.value = true
  } catch (e) {
    error.value = e.message
  }
}

function jumpTo(seconds) {
  startAt.value = Math.floor(seconds) // YouTube only accepts whole seconds
  jumps.value++
}

onMounted(loadVideo)
</script>

<template>
  <p v-if="video"><RouterLink :to="`/projects/${video.project_id}`">Back to project</RouterLink></p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <template v-if="video">
    <h1>{{ video.title }}</h1>

    <div class="columns">
      <!-- A new key makes Vue rebuild the player, so clicking the same line twice also works -->
      <iframe
        :key="jumps"
        :src="playerUrl"
        title="YouTube player"
        allow="autoplay; fullscreen"
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>

      <section>
        <h2>Transcript</h2>
        <p v-if="video.transcript.length" class="hint">
          Click a time to play the video from there. Click a line to correct it.
          <span role="status">{{ saved ? 'Saved.' : '' }}</span>
        </p>
        <ol v-if="video.transcript.length">
          <li v-for="segment in video.transcript" :key="segment.id">
            <button :aria-label="`Play from ${formatTime(segment.start_seconds)}`" @click="jumpTo(segment.start_seconds)">
              {{ formatTime(segment.start_seconds) }}
            </button>
            <!-- @change runs when the user leaves the line after changing it -->
            <textarea
              v-model="segment.text"
              rows="1"
              :aria-label="`Line at ${formatTime(segment.start_seconds)}`"
              @change="saveLine(segment)"
            ></textarea>
          </li>
        </ol>
        <template v-else>
          <p>This video has no transcript yet.</p>
          <button class="primary" :disabled="loading" @click="getTranscript">Get transcript</button>
          <p v-if="loading" role="status">Getting the transcript. This takes about 10 seconds.</p>
        </template>
      </section>
    </div>
  </template>
</template>

<style scoped>
h1 {
  overflow-wrap: anywhere;
}

.columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  align-items: start;
}

iframe {
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
  border-radius: 6px;
}

h2 {
  margin-top: 0;
}

ol {
  max-height: 70vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

li {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding: 0.3rem 0;
}

li button {
  flex: 0 0 4.5rem;
  padding: 0.1rem 0.4rem;
  color: var(--accent);
}

/* Looks like normal text until you hover or click it */
textarea {
  flex: 1;
  padding: 0.1rem 0.4rem;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  resize: none;
  field-sizing: content; /* grows with its text */
}

textarea:hover,
textarea:focus {
  border-color: var(--line);
}

.hint {
  color: var(--muted);
}

/* On a narrow screen, put the transcript below the player */
@media (max-width: 45rem) {
  .columns {
    grid-template-columns: 1fr;
  }
}
</style>
