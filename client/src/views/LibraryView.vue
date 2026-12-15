<script setup>
import { onMounted, ref } from 'vue'
import { api } from '../api.js'

const projects = ref([])
const trashed = ref([])
const loaded = ref(false)
const error = ref('')
const newTitle = ref('')
const editingId = ref(null) // the project being renamed
const editTitle = ref('')
const lastTrashed = ref(null) // the project the Undo button restores

async function load() {
  try {
    projects.value = await api('GET', '/projects')
    trashed.value = await api('GET', '/projects/trash')
    loaded.value = true
  } catch (e) {
    error.value = e.message
  }
}

// Sends a change to the server, then reloads the lists. Returns true if it worked.
async function save(method, path, body) {
  error.value = ''
  try {
    await api(method, path, body)
  } catch (e) {
    error.value = e.message
    return false
  }
  await load()
  return true
}

async function create() {
  const worked = await save('POST', '/projects', { title: newTitle.value })
  if (worked) newTitle.value = ''
}

function startRename(project) {
  editingId.value = project.id
  editTitle.value = project.title
}

async function saveRename(project) {
  const worked = await save('PATCH', `/projects/${project.id}`, { title: editTitle.value })
  if (worked) editingId.value = null
}

async function moveToTrash(project) {
  const worked = await save('POST', `/projects/${project.id}/trash`)
  if (worked) lastTrashed.value = project
}

async function restore(project) {
  const worked = await save('POST', `/projects/${project.id}/restore`)
  if (worked) lastTrashed.value = null
}

async function deleteForever(project) {
  const sure = confirm(`Permanently delete "${project.title}" and everything in it? This cannot be undone.`)
  if (!sure) return
  const worked = await save('DELETE', `/projects/${project.id}`)
  if (worked) lastTrashed.value = null
}

function videoCount(count) {
  return count === 1 ? '1 video' : `${count} videos`
}

function formatDate(date) {
  // The database saves UTC time. Adding "Z" tells JavaScript that.
  return new Date(date.replace(' ', 'T') + 'Z').toLocaleDateString('en', { dateStyle: 'medium' })
}

// Puts the cursor in the rename field when it appears (used as v-focus in the template).
const vFocus = { mounted: (input) => input.focus() }

onMounted(load)
</script>

<template>
  <h1>Library</h1>

  <form class="row" @submit.prevent="create">
    <label for="new-title">New project</label>
    <input id="new-title" v-model="newTitle" maxlength="200" required placeholder="e.g. Typography lectures" />
    <button class="primary">Create</button>
  </form>

  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div role="status">
    <p v-if="lastTrashed" class="undo">
      “{{ lastTrashed.title }}” was moved to the trash.
      <button @click="restore(lastTrashed)">Undo</button>
    </p>
  </div>

  <template v-if="loaded">
    <ul v-if="projects.length" class="projects">
      <li v-for="project in projects" :key="project.id">
        <form v-if="editingId === project.id" class="row" @submit.prevent="saveRename(project)">
          <input
            v-focus
            v-model="editTitle"
            aria-label="Project title"
            maxlength="200"
            required
            @keydown.esc="editingId = null"
          />
          <button class="primary">Save</button>
          <button type="button" @click="editingId = null">Cancel</button>
        </form>
        <template v-else>
          <div class="details">
            <h2><RouterLink :to="`/projects/${project.id}`">{{ project.title }}</RouterLink></h2>
            <p>{{ videoCount(project.video_count) }}, updated {{ formatDate(project.updated_at) }}</p>
          </div>
          <button :aria-label="`Rename ${project.title}`" @click="startRename(project)">Rename</button>
          <button :aria-label="`Move ${project.title} to trash`" @click="moveToTrash(project)">Move to trash</button>
        </template>
      </li>
    </ul>
    <p v-else>No projects yet. Create one to start collecting videos.</p>

    <details v-if="trashed.length" class="trash">
      <summary>Trash ({{ trashed.length }})</summary>
      <ul class="projects">
        <li v-for="project in trashed" :key="project.id">
          <div class="details">
            <h2>{{ project.title }}</h2>
            <p>{{ videoCount(project.video_count) }}, deleted {{ formatDate(project.deleted_at) }}</p>
          </div>
          <button :aria-label="`Restore ${project.title}`" @click="restore(project)">Restore</button>
          <button class="danger" :aria-label="`Delete ${project.title} permanently`" @click="deleteForever(project)">
            Delete permanently
          </button>
        </li>
      </ul>
    </details>
  </template>
</template>

<style scoped>
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
}

.row input {
  flex: 1 1 14rem;
}

.projects {
  margin: 1.5rem 0;
  padding: 0;
  list-style: none;
}

.projects li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 0;
  border-bottom: 1px solid var(--line);
}

.details {
  flex: 1 1 14rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.details h2 {
  margin: 0;
  font-size: 1.1rem;
}

.details p {
  margin: 0;
  color: var(--muted);
}

.undo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.trash {
  margin-top: 2.5rem;
}

.trash summary {
  cursor: pointer;
}
</style>
