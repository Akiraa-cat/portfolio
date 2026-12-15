<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import '~/assets/admin.css'

useHead({
  title: 'Portfolio Admin',
  meta: [{ name: 'robots', content: 'noindex,nofollow' }]
})

type ResourceName =
  'projects' | 'films' | 'certificates' | 'galleries' | 'gallery-categories'

const authenticated = ref(false)
const authChecked = ref(false)
const password = ref('')
const loginError = ref('')
const activeTab = ref<ResourceName>('projects')
const loading = ref(false)
const notice = ref('')
const uploadInput = ref<HTMLInputElement>()
const uploadFolder = ref('')
const uploadPrefix = ref('')
const uploadTarget = ref('')
const cropModalOpen = ref(false)
const cropCanvas = ref<HTMLCanvasElement>()
const cropZoom = ref(1)
const cropAspect = ref(4 / 3)
const cropX = ref(0)
const cropY = ref(0)
let cropSourceImage: HTMLImageElement | null = null
let cropObjectUrl = ''
let cropFile: File | null = null
let cropDragStart: {
  x: number
  y: number
  offsetX: number
  offsetY: number
} | null = null

const data = reactive<Record<ResourceName, any[]>>({
  projects: [],
  films: [],
  certificates: [],
  galleries: [],
  'gallery-categories': []
})

const forms = reactive<Record<ResourceName, Record<string, any>>>({
  projects: {
    id: '',
    title: '',
    description: '',
    url: '',
    image_1: '',
    image_2: '',
    image_3: '',
    sort_order: 0
  },
  films: {
    id: '',
    title: '',
    description: '',
    url: '',
    landscape_image: '',
    portrait_image: '',
    sort_order: 0
  },
  certificates: {
    id: '',
    title: '',
    image: '',
    sort_order: 0
  },
  galleries: {
    id: '',
    category_id: '',
    title: '',
    image: '',
    height: 300,
    sort_order: 0
  },
  'gallery-categories': {
    id: '',
    name: '',
    slug: '',
    sort_order: 0
  }
})

const tabs: Array<{ key: ResourceName; label: string }> = [
  { key: 'projects', label: 'Projects' },
  { key: 'films', label: 'Films' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'galleries', label: 'Gallery' },
  { key: 'gallery-categories', label: 'Gallery Categories' }
]

const activeItems = computed(() => data[activeTab.value])
const galleryCategories = computed(() => data['gallery-categories'])
const selectedGalleryCategory = computed(
  () =>
    galleryCategories.value.find(
      (category) => category.id === forms.galleries.category_id
    ) || null
)

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...options.headers
    }
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(
      payload.statusMessage || payload.message || 'Request failed.'
    )
  }
  return payload
}

async function checkSession() {
  try {
    await api('/api/admin/session')
    authenticated.value = true
  } catch {
    authenticated.value = false
  } finally {
    authChecked.value = true
  }
}

async function login() {
  loginError.value = ''
  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: password.value })
    })
    authenticated.value = true
    password.value = ''
    await loadData()
  } catch (error) {
    loginError.value = error instanceof Error ? error.message : 'Login failed.'
  }
}

async function logout() {
  await api('/api/admin/logout', { method: 'POST', body: '{}' })
  authenticated.value = false
}

async function loadData() {
  loading.value = true
  try {
    await Promise.all(
      tabs.map(async ({ key }) => {
        data[key] = await api(`/api/admin/${key}`)
      })
    )
  } finally {
    loading.value = false
  }
}

function reset(resource: ResourceName) {
  const defaults = {
    projects: {
      id: '',
      title: '',
      description: '',
      url: '',
      image_1: '',
      image_2: '',
      image_3: '',
      sort_order: 0
    },
    films: {
      id: '',
      title: '',
      description: '',
      url: '',
      landscape_image: '',
      portrait_image: '',
      sort_order: 0
    },
    certificates: {
      id: '',
      title: '',
      image: '',
      sort_order: 0
    },
    galleries: {
      id: '',
      category_id: '',
      title: '',
      image: '',
      height: 300,
      sort_order: 0
    },
    'gallery-categories': {
      id: '',
      name: '',
      slug: '',
      sort_order: 0
    }
  }
  Object.assign(forms[resource], defaults[resource])
}

function edit(resource: ResourceName, item: Record<string, any>) {
  activeTab.value = resource
  Object.assign(forms[resource], item)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function save(resource: ResourceName) {
  notice.value = ''
  try {
    await api(`/api/admin/${resource}`, {
      method: 'POST',
      body: JSON.stringify(forms[resource])
    })
    notice.value = 'Saved successfully.'
    reset(resource)
    await loadData()
  } catch (error) {
    notice.value = error instanceof Error ? error.message : 'Save failed.'
  }
}

async function remove(resource: ResourceName, id: string) {
  if (!window.confirm('Delete this item?')) return
  try {
    await api(`/api/admin/${resource}?id=${encodeURIComponent(id)}`, {
      method: 'DELETE'
    })
    await loadData()
  } catch (error) {
    notice.value = error instanceof Error ? error.message : 'Delete failed.'
  }
}

function chooseUpload(folder: string, prefix: string, target: string) {
  uploadFolder.value = folder
  uploadPrefix.value = prefix
  uploadTarget.value = target
  uploadInput.value?.click()
}

function drawCrop() {
  const canvas = cropCanvas.value
  const image = cropSourceImage
  if (!canvas || !image) return

  const context = canvas.getContext('2d')
  if (!context) return

  const width = 1200
  const height = Math.round(width / cropAspect.value)
  canvas.width = width
  canvas.height = height

  const scale =
    Math.max(width / image.naturalWidth, height / image.naturalHeight) *
    cropZoom.value
  const drawWidth = image.naturalWidth * scale
  const drawHeight = image.naturalHeight * scale
  const maxX = Math.max(0, (drawWidth - width) / 2)
  const maxY = Math.max(0, (drawHeight - height) / 2)
  const offsetX = Math.max(-maxX, Math.min(maxX, cropX.value))
  const offsetY = Math.max(-maxY, Math.min(maxY, cropY.value))

  context.clearRect(0, 0, width, height)
  context.drawImage(
    image,
    (width - drawWidth) / 2 + offsetX,
    (height - drawHeight) / 2 + offsetY,
    drawWidth,
    drawHeight
  )
}

async function openCrop(file: File) {
  cropFile = file
  cropZoom.value = 1
  cropX.value = 0
  cropY.value = 0
  cropAspect.value =
    uploadFolder.value === 'film'
      ? uploadPrefix.value === 'L'
        ? 16 / 9
        : 2 / 3
      : 4 / 3
  cropObjectUrl = URL.createObjectURL(file)
  cropSourceImage = new Image()
  cropSourceImage.onload = async () => {
    cropModalOpen.value = true
    await nextTick()
    drawCrop()
  }
  cropSourceImage.src = cropObjectUrl
}

function closeCrop() {
  cropModalOpen.value = false
  cropFile = null
  cropSourceImage = null
  if (cropObjectUrl) URL.revokeObjectURL(cropObjectUrl)
  cropObjectUrl = ''
}

function startCropDrag(event: PointerEvent) {
  cropDragStart = {
    x: event.clientX,
    y: event.clientY,
    offsetX: cropX.value,
    offsetY: cropY.value
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function moveCrop(event: PointerEvent) {
  if (!cropDragStart) return
  cropX.value = cropDragStart.offsetX + event.clientX - cropDragStart.x
  cropY.value = cropDragStart.offsetY + event.clientY - cropDragStart.y
  drawCrop()
}

function endCropDrag() {
  cropDragStart = null
}

async function uploadFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', uploadFolder.value)
  formData.append('prefix', uploadPrefix.value)

  const result = await api('/api/admin/upload', {
    method: 'POST',
    body: formData
  })
  const [resource, field] = uploadTarget.value.split('.')
  if (!resource || !field || !(resource in forms)) {
    throw new Error('Invalid upload target.')
  }
  forms[resource as ResourceName][field] = result.path
  notice.value = `Uploaded to ${result.path}`
}

async function uploadImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  try {
    await openCrop(file)
  } catch (error) {
    notice.value = error instanceof Error ? error.message : 'Upload failed.'
  } finally {
    input.value = ''
  }
}

async function applyCrop() {
  const canvas = cropCanvas.value
  if (!canvas || !cropFile) return

  try {
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error('Crop failed.')),
        'image/jpeg',
        0.92
      )
    })
    const filename = cropFile.name.replace(/\.[^.]+$/, '.jpg')
    await uploadFile(new File([blob], filename, { type: 'image/jpeg' }))
    closeCrop()
  } catch (error) {
    notice.value = error instanceof Error ? error.message : 'Upload failed.'
  }
}

onMounted(async () => {
  await checkSession()
  if (authenticated.value) await loadData()
})
</script>

<template>
  <main class="admin-page">
    <section v-if="!authChecked" class="admin-loading">
      Checking access...
    </section>

    <section v-else-if="!authenticated" class="admin-login">
      <div class="admin-login-card">
        <p class="admin-eyebrow">Private workspace</p>
        <h1>Portfolio Admin</h1>
        <p>Enter the admin password configured in your environment.</p>
        <form @submit.prevent="login">
          <label for="admin-password">Password</label>
          <input
            id="admin-password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
          />
          <button type="submit">Enter dashboard</button>
          <p v-if="loginError" class="admin-error">{{ loginError }}</p>
        </form>
      </div>
    </section>

    <section v-else class="admin-dashboard">
      <header class="admin-header">
        <div>
          <p class="admin-eyebrow">Content management</p>
          <h1>Portfolio Admin</h1>
        </div>
        <div class="admin-header-actions">
          <a href="/" target="_blank" rel="noopener">View site</a>
          <button type="button" @click="logout">Log out</button>
        </div>
      </header>

      <nav class="admin-tabs" aria-label="Content sections">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          :class="{ active: activeTab === tab.key }"
          @click="activeTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </nav>

      <p v-if="notice" class="admin-notice">{{ notice }}</p>
      <input
        ref="uploadInput"
        class="admin-upload-input"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        @change="uploadImage"
      />

      <div v-if="loading" class="admin-loading">Loading content...</div>

      <div v-else class="admin-workspace">
        <section class="admin-editor">
          <div class="admin-section-title">
            <h2>
              {{
                activeTab === 'galleries'
                  ? 'Gallery item'
                  : activeTab.slice(0, -1)
              }}
            </h2>
            <button type="button" @click="reset(activeTab)">Clear</button>
          </div>

          <form
            v-if="activeTab === 'projects'"
            @submit.prevent="save('projects')"
          >
            <label
              >Title<input v-model="forms.projects.title" required
            /></label>
            <label
              >Description<textarea
                v-model="forms.projects.description"
                rows="4"
                required
              />
            </label>
            <label
              >Project URL<input
                v-model="forms.projects.url"
                type="url"
                placeholder="https://"
            /></label>
            <label
              >Image 1 — URL or local path<input
                v-model="forms.projects.image_1"
                required
                placeholder="https://images.unsplash.com/... or /images/project/file.jpg"
              /><button
                type="button"
                @click="chooseUpload('project', '', 'projects.image_1')"
              >
                Upload
              </button></label
            >
            <div v-if="forms.projects.image_1" class="admin-image-preview">
              <img :src="forms.projects.image_1" alt="Image 1 preview" />
            </div>
            <label
              >Image 2 — URL or local path<input
                v-model="forms.projects.image_2"
                placeholder="https://..."
              /><button
                type="button"
                @click="chooseUpload('project', '', 'projects.image_2')"
              >
                Upload
              </button></label
            >
            <div v-if="forms.projects.image_2" class="admin-image-preview">
              <img :src="forms.projects.image_2" alt="Image 2 preview" />
            </div>
            <label
              >Image 3 — URL or local path<input
                v-model="forms.projects.image_3"
                placeholder="https://..."
              /><button
                type="button"
                @click="chooseUpload('project', '', 'projects.image_3')"
              >
                Upload
              </button></label
            >
            <div v-if="forms.projects.image_3" class="admin-image-preview">
              <img :src="forms.projects.image_3" alt="Image 3 preview" />
            </div>
            <label
              >Sort order<input
                v-model.number="forms.projects.sort_order"
                type="number"
                min="0"
            /></label>
            <button class="admin-primary" type="submit">Save project</button>
          </form>

          <form
            v-else-if="activeTab === 'films'"
            @submit.prevent="save('films')"
          >
            <label>Title<input v-model="forms.films.title" required /></label>
            <label
              >Description<textarea
                v-model="forms.films.description"
                rows="4"
                required
              />
            </label>
            <label
              >Film URL<input
                v-model="forms.films.url"
                type="url"
                placeholder="https://"
            /></label>
            <label
              >Landscape image — URL or local path<input
                v-model="forms.films.landscape_image"
                required
                placeholder="https://..."
              /><button
                type="button"
                @click="chooseUpload('film', 'L', 'films.landscape_image')"
              >
                Upload L
              </button></label
            >
            <div
              v-if="forms.films.landscape_image"
              class="admin-image-preview landscape"
            >
              <img
                :src="forms.films.landscape_image"
                alt="Landscape image preview"
              />
            </div>
            <label
              >Portrait image — URL or local path<input
                v-model="forms.films.portrait_image"
                required
                placeholder="https://..."
              /><button
                type="button"
                @click="chooseUpload('film', 'P', 'films.portrait_image')"
              >
                Upload P
              </button></label
            >
            <div
              v-if="forms.films.portrait_image"
              class="admin-image-preview portrait"
            >
              <img
                :src="forms.films.portrait_image"
                alt="Portrait image preview"
              />
            </div>
            <label
              >Sort order<input
                v-model.number="forms.films.sort_order"
                type="number"
                min="0"
            /></label>
            <button class="admin-primary" type="submit">Save film</button>
          </form>

          <form
            v-else-if="activeTab === 'certificates'"
            @submit.prevent="save('certificates')"
          >
            <label
              >Title<input v-model="forms.certificates.title" required
            /></label>
            <label
              >Certificate image — URL or local path<input
                v-model="forms.certificates.image"
                required
                placeholder="https://..."
              /><button
                type="button"
                @click="chooseUpload('certificate', '', 'certificates.image')"
              >
                Upload
              </button></label
            >
            <div v-if="forms.certificates.image" class="admin-image-preview">
              <img
                :src="forms.certificates.image"
                alt="Certificate image preview"
              />
            </div>
            <label
              >Sort order<input
                v-model.number="forms.certificates.sort_order"
                type="number"
                min="0"
            /></label>
            <button class="admin-primary" type="submit">
              Save certificate
            </button>
          </form>

          <form
            v-else-if="activeTab === 'gallery-categories'"
            @submit.prevent="save('gallery-categories')"
          >
            <label
              >Name<input v-model="forms['gallery-categories'].name" required
            /></label>
            <label
              >Slug<input
                v-model="forms['gallery-categories'].slug"
                required
                placeholder="travel"
            /></label>
            <label
              >Sort order<input
                v-model.number="forms['gallery-categories'].sort_order"
                type="number"
                min="0"
            /></label>
            <button class="admin-primary" type="submit">
              Save gallery category
            </button>
          </form>

          <form v-else @submit.prevent="save('galleries')">
            <label
              >Category<select v-model="forms.galleries.category_id" required>
                <option value="" disabled>Select a category</option>
                <option
                  v-for="category in galleryCategories"
                  :key="category.id"
                  :value="category.id"
                >
                  {{ category.name }}
                </option>
              </select></label
            >
            <label
              >Title<input v-model="forms.galleries.title" required
            /></label>
            <label
              >Image — URL or local path<input
                v-model="forms.galleries.image"
                required
                placeholder="https://..."
              /><button
                type="button"
                @click="
                  chooseUpload(
                    `gallery/${selectedGalleryCategory?.slug || 'uncategorized'}`,
                    '',
                    'galleries.image'
                  )
                "
              >
                Upload
              </button></label
            >
            <div v-if="forms.galleries.image" class="admin-image-preview">
              <img :src="forms.galleries.image" alt="Gallery image preview" />
            </div>
            <label
              >Height<input
                v-model.number="forms.galleries.height"
                type="number"
                min="180"
                max="600"
            /></label>
            <label
              >Sort order<input
                v-model.number="forms.galleries.sort_order"
                type="number"
                min="0"
            /></label>
            <button class="admin-primary" type="submit">
              Save gallery item
            </button>
          </form>
        </section>

        <section class="admin-list">
          <h2>{{ tabs.find((tab) => tab.key === activeTab)?.label }}</h2>
          <p v-if="activeItems.length === 0" class="admin-empty">
            No items yet.
          </p>
          <article
            v-for="item in activeItems"
            :key="item.id"
            class="admin-item"
          >
            <img
              v-if="item.image || item.image_1 || item.portrait_image"
              :src="item.image || item.image_1 || item.portrait_image"
              alt=""
            />
            <div>
              <h3>{{ item.title || item.name }}</h3>
              <p>
                {{
                  item.category_name ||
                  item.category ||
                  item.description ||
                  item.url ||
                  item.slug ||
                  ''
                }}
              </p>
            </div>
            <div class="admin-item-actions">
              <button type="button" @click="edit(activeTab, item)">Edit</button>
              <button type="button" @click="remove(activeTab, item.id)">
                Delete
              </button>
            </div>
          </article>
        </section>
      </div>
    </section>
    <div
      v-if="cropModalOpen"
      class="admin-crop-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-title"
    >
      <div class="admin-crop-card">
        <div class="admin-crop-header">
          <div>
            <p class="admin-eyebrow">Image editor</p>
            <h2 id="crop-title">Crop and preview</h2>
          </div>
          <button type="button" @click="closeCrop">Close</button>
        </div>
        <canvas
          ref="cropCanvas"
          :style="{ aspectRatio: cropAspect }"
          @pointerdown="startCropDrag"
          @pointermove="moveCrop"
          @pointerup="endCropDrag"
          @pointercancel="endCropDrag"
        />
        <label class="admin-crop-zoom">
          Zoom
          <input
            v-model.number="cropZoom"
            type="range"
            min="1"
            max="3"
            step="0.01"
            @input="drawCrop"
          />
        </label>
        <p>Drag the image to reposition it before uploading.</p>
        <div class="admin-crop-actions">
          <button type="button" @click="closeCrop">Cancel</button>
          <button type="button" class="admin-primary" @click="applyCrop">
            Apply crop and upload
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
