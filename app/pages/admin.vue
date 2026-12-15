<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  reactive,
  ref,
  type CSSProperties
} from 'vue'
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
const cropSaving = ref(false)
const cropProgress = ref<'processing' | 'uploading'>('processing')
const cropStage = ref<HTMLDivElement>()
const cropImageAspect = ref(4 / 3)
const cropImageSrc = ref('')
const editorModalOpen = ref(false)
const deleteTarget = ref<{
  resource: ResourceName
  id: string
  label: string
} | null>(null)
const deleting = ref(false)
const deleteError = ref('')
const cropRect = reactive({ x: 0.06, y: 0.06, width: 0.88, height: 0.88 })
let cropSourceImage: HTMLImageElement | null = null
let cropObjectUrl = ''
let cropFile: File | null = null
type CropHandle =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'right'
  | 'bottom-right'
  | 'bottom'
  | 'bottom-left'
  | 'left'

type CropRect = { x: number; y: number; width: number; height: number }

let cropDragStart: {
  pointerX: number
  pointerY: number
  boundsWidth: number
  boundsHeight: number
  handle: CropHandle
  rect: CropRect
} | null = null
const cropHandles: CropHandle[] = [
  'top-left',
  'top',
  'top-right',
  'right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'left'
]
const cropShadePath = computed(() => {
  const left = cropRect.x * 1000
  const top = cropRect.y * 1000
  const right = (cropRect.x + cropRect.width) * 1000
  const bottom = (cropRect.y + cropRect.height) * 1000
  return `M0 0H1000V1000H0Z M${left} ${top}H${right}V${bottom}H${left}Z`
})
const cropGridPath = computed(() => {
  const left = cropRect.x * 1000
  const top = cropRect.y * 1000
  const right = (cropRect.x + cropRect.width) * 1000
  const bottom = (cropRect.y + cropRect.height) * 1000
  const verticalOne = left + (right - left) / 3
  const verticalTwo = left + ((right - left) * 2) / 3
  const horizontalOne = top + (bottom - top) / 3
  const horizontalTwo = top + ((bottom - top) * 2) / 3
  return `M${verticalOne} ${top}V${bottom} M${verticalTwo} ${top}V${bottom} M${left} ${horizontalOne}H${right} M${left} ${horizontalTwo}H${right}`
})
const cropCornerPath = computed(() => {
  const left = cropRect.x * 1000
  const top = cropRect.y * 1000
  const right = (cropRect.x + cropRect.width) * 1000
  const bottom = (cropRect.y + cropRect.height) * 1000
  const corner = Math.min(right - left, bottom - top, 72)
  return `M${left + corner} ${top}H${left}V${top + corner} M${right - corner} ${top}H${right}V${top + corner} M${right} ${bottom - corner}V${bottom}H${right - corner} M${left + corner} ${bottom}H${left}V${bottom - corner}`
})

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
  editorModalOpen.value = true
}

function closeEditor() {
  if (!editorModalOpen.value) return
  reset(activeTab.value)
  editorModalOpen.value = false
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
    editorModalOpen.value = false
    await loadData()
  } catch (error) {
    notice.value = error instanceof Error ? error.message : 'Save failed.'
  }
}

function requestDelete(resource: ResourceName, item: Record<string, any>) {
  deleteError.value = ''
  deleteTarget.value = {
    resource,
    id: item.id,
    label: item.title || item.name || item.category_name || 'this item'
  }
}

function cancelDelete() {
  if (deleting.value) return
  deleteTarget.value = null
  deleteError.value = ''
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target || deleting.value) return

  deleting.value = true
  try {
    await api(
      `/api/admin/${target.resource}?id=${encodeURIComponent(target.id)}`,
      {
        method: 'DELETE'
      }
    )
    deleteTarget.value = null
    deleteError.value = ''
    notice.value = 'Deleted successfully.'
    await loadData()
  } catch (error) {
    deleteError.value =
      error instanceof Error ? error.message : 'Delete failed.'
  } finally {
    deleting.value = false
  }
}

function chooseUpload(folder: string, prefix: string, target: string) {
  uploadFolder.value = folder
  uploadPrefix.value = prefix
  uploadTarget.value = target
  uploadInput.value?.click()
}

function editPreviewCrop(
  source: string,
  folder: string,
  prefix: string,
  target: string
) {
  uploadFolder.value = folder
  uploadPrefix.value = prefix
  uploadTarget.value = target
  openCropSource(source)
}

async function openCropSource(source: string, file: File | null = null) {
  if (cropObjectUrl) URL.revokeObjectURL(cropObjectUrl)
  cropObjectUrl = ''
  cropImageSrc.value = ''
  cropSaving.value = false
  cropProgress.value = 'processing'
  cropFile = file
  Object.assign(cropRect, { x: 0.06, y: 0.06, width: 0.88, height: 0.88 })
  let imageSource = ''
  let loadCrossOrigin = false
  try {
    if (file) {
      cropObjectUrl = URL.createObjectURL(file)
      imageSource = cropObjectUrl
    } else {
      const imageUrl = new URL(source, window.location.href)
      if (!['http:', 'https:'].includes(imageUrl.protocol)) {
        throw new Error('Enter an HTTP(S) image URL before cropping.')
      }

      if (imageUrl.origin === window.location.origin) {
        imageSource = imageUrl.href
      } else {
        const response = await fetch(
          `/api/admin/crop-source?url=${encodeURIComponent(imageUrl.href)}`,
          { credentials: 'same-origin' }
        )
        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as {
            statusMessage?: string
          }
          if (
            response.status === 400 &&
            payload.statusMessage ===
              'This image host is not supported for cropping.'
          ) {
            imageSource = imageUrl.href
            loadCrossOrigin = true
          } else {
            throw new Error(
              payload.statusMessage || 'Could not load this image for cropping.'
            )
          }
        } else {
          cropObjectUrl = URL.createObjectURL(await response.blob())
          imageSource = cropObjectUrl
        }
      }
    }
  } catch (error) {
    cropFile = null
    notice.value =
      error instanceof Error
        ? error.message
        : 'Could not load this image for cropping.'
    return
  }

  cropImageSrc.value = imageSource
  const image = new Image()
  cropSourceImage = image
  image.onload = async () => {
    if (cropSourceImage !== image) return
    cropImageAspect.value = image.naturalWidth / image.naturalHeight
    cropModalOpen.value = true
    await nextTick()
  }
  image.onerror = () => {
    if (cropSourceImage !== image) return
    closeCrop()
    notice.value =
      'Could not load this image for cropping. Use an HTTP(S) image URL that allows CORS, or upload the image file.'
  }
  if (loadCrossOrigin) image.crossOrigin = 'anonymous'
  image.src = imageSource
}

function openCrop(file: File) {
  openCropSource('', file)
}

function closeCrop() {
  cropModalOpen.value = false
  cropSaving.value = false
  cropProgress.value = 'processing'
  cropFile = null
  cropSourceImage = null
  cropDragStart = null
  if (cropObjectUrl) URL.revokeObjectURL(cropObjectUrl)
  cropObjectUrl = ''
  cropImageSrc.value = ''
}

function cropHandleStyle(handle: CropHandle): CSSProperties {
  const left =
    handle === 'top' || handle === 'bottom'
      ? cropRect.x
      : handle.includes('left')
        ? cropRect.x
        : handle.includes('right')
          ? cropRect.x + cropRect.width
          : cropRect.x + cropRect.width / 2
  const top =
    handle === 'left' || handle === 'right'
      ? cropRect.y
      : handle.startsWith('top')
        ? cropRect.y
        : handle.startsWith('bottom')
          ? cropRect.y + cropRect.height
          : cropRect.y + cropRect.height / 2

  return {
    left: `${left * 100}%`,
    top: `${top * 100}%`,
    width:
      handle === 'top' || handle === 'bottom'
        ? `${cropRect.width * 100}%`
        : undefined,
    height:
      handle === 'left' || handle === 'right'
        ? `${cropRect.height * 100}%`
        : undefined
  }
}

function startCropResize(event: PointerEvent, handle: CropHandle) {
  const bounds = cropStage.value?.getBoundingClientRect()
  if (!bounds) return

  cropDragStart = {
    pointerX: event.clientX,
    pointerY: event.clientY,
    boundsWidth: bounds.width,
    boundsHeight: bounds.height,
    handle,
    rect: { ...cropRect }
  }
  ;(event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId)
}

function moveCrop(event: PointerEvent) {
  if (!cropDragStart) return

  const { handle, rect, boundsWidth, boundsHeight } = cropDragStart
  const dx = (event.clientX - cropDragStart.pointerX) / boundsWidth
  const dy = (event.clientY - cropDragStart.pointerY) / boundsHeight
  const minSize = 0.12
  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.width
  let bottom = rect.y + rect.height

  if (handle.includes('left'))
    left = Math.max(0, Math.min(right - minSize, rect.x + dx))
  if (handle.includes('right'))
    right = Math.min(1, Math.max(left + minSize, rect.x + rect.width + dx))
  if (handle.startsWith('top'))
    top = Math.max(0, Math.min(bottom - minSize, rect.y + dy))
  if (handle.startsWith('bottom'))
    bottom = Math.min(1, Math.max(top + minSize, rect.y + rect.height + dy))

  Object.assign(cropRect, {
    x: left,
    y: top,
    width: right - left,
    height: bottom - top
  })
}

function endCropDrag() {
  cropDragStart = null
}

function replaceCropPhoto() {
  if (!uploadInput.value) return
  uploadInput.value.value = ''
  uploadInput.value.click()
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
  const image = cropSourceImage
  if (!image || cropSaving.value) return

  cropSaving.value = true
  cropProgress.value = 'processing'
  try {
    const sourceX = cropRect.x * image.naturalWidth
    const sourceY = cropRect.y * image.naturalHeight
    const sourceWidth = cropRect.width * image.naturalWidth
    const sourceHeight = cropRect.height * image.naturalHeight
    const scale = Math.min(1, 1800 / Math.max(sourceWidth, sourceHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(sourceWidth * scale))
    canvas.height = Math.max(1, Math.round(sourceHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not prepare the cropped image.')
    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height
    )
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error('Crop failed.')),
        'image/jpeg',
        0.92
      )
    })
    cropProgress.value = 'uploading'
    const filename = (cropFile?.name || 'cropped-image.jpg').replace(
      /\.[^.]+$/,
      '.jpg'
    )
    await uploadFile(new File([blob], filename, { type: 'image/jpeg' }))
    closeCrop()
  } catch (error) {
    notice.value =
      error instanceof DOMException && error.name === 'SecurityError'
        ? 'This image host does not allow browser cropping. Try an image URL that allows CORS or upload the image file.'
        : error instanceof Error
          ? error.message
          : 'Upload failed.'
  } finally {
    cropSaving.value = false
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
        <div
          v-if="editorModalOpen"
          class="admin-editor-backdrop"
          @click.self="closeEditor"
        />
        <section
          class="admin-editor"
          :class="{ 'admin-editor-modal': editorModalOpen }"
          :aria-modal="editorModalOpen ? 'true' : undefined"
          :role="editorModalOpen ? 'dialog' : undefined"
          :aria-labelledby="editorModalOpen ? 'editor-title' : undefined"
        >
          <div class="admin-section-title">
            <div>
              <p v-if="editorModalOpen" class="admin-eyebrow">Editing</p>
              <h2 :id="editorModalOpen ? 'editor-title' : undefined">
                {{
                  activeTab === 'galleries'
                    ? 'Gallery item'
                    : activeTab.slice(0, -1)
                }}
              </h2>
            </div>
            <div class="admin-section-actions">
              <button type="button" @click="reset(activeTab)">Clear</button>
              <button
                v-if="editorModalOpen"
                type="button"
                class="admin-modal-close"
                aria-label="Cancel edit"
                title="Cancel edit"
                @click="closeEditor"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit image 1 crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.projects.image_1,
                    'project',
                    '',
                    'projects.image_1'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit image 2 crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.projects.image_2,
                    'project',
                    '',
                    'projects.image_2'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit image 3 crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.projects.image_3,
                    'project',
                    '',
                    'projects.image_3'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit landscape image crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.films.landscape_image,
                    'film',
                    'L',
                    'films.landscape_image'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit portrait image crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.films.portrait_image,
                    'film',
                    'P',
                    'films.portrait_image'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit certificate image crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.certificates.image,
                    'certificate',
                    '',
                    'certificates.image'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              <button
                type="button"
                class="admin-preview-crop"
                aria-label="Edit gallery image crop"
                title="Edit crop"
                @click="
                  editPreviewCrop(
                    forms.galleries.image,
                    `gallery/${selectedGalleryCategory?.slug || 'uncategorized'}`,
                    '',
                    'galleries.image'
                  )
                "
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 3H3v5m13-5h5v5m0 8v5h-5M8 21H3v-5M8 8h8v8H8z" />
                </svg>
              </button>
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
              v-if="
                item.image ||
                item.image_1 ||
                item.landscape_image ||
                item.portrait_image
              "
              :src="
                item.image ||
                item.image_1 ||
                item.landscape_image ||
                item.portrait_image
              "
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
              <button type="button" @click="requestDelete(activeTab, item)">
                Delete
              </button>
            </div>
          </article>
        </section>
      </div>
    </section>
    <div
      v-if="deleteTarget"
      class="admin-dialog-backdrop"
      role="presentation"
      @click.self="cancelDelete"
    >
      <section
        class="admin-confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
      >
        <div class="admin-confirm-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 3 2.8 20h18.4L12 3Z" />
            <path d="M12 9v5m0 3h.01" />
          </svg>
        </div>
        <p class="admin-eyebrow">Please confirm</p>
        <h2 id="delete-title">Delete this item?</h2>
        <p id="delete-description">
          “{{ deleteTarget.label }}” will be permanently removed.
        </p>
        <p v-if="deleteError" class="admin-error">{{ deleteError }}</p>
        <div class="admin-confirm-actions">
          <button
            type="button"
            class="admin-confirm-cancel"
            :disabled="deleting"
            @click="cancelDelete"
          >
            Cancel
          </button>
          <button
            type="button"
            class="admin-confirm-delete"
            :disabled="deleting"
            @click="confirmDelete"
          >
            <span
              v-if="deleting"
              class="admin-button-spinner"
              aria-hidden="true"
            />
            {{ deleting ? 'Deleting...' : 'Delete' }}
          </button>
        </div>
      </section>
    </div>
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
            <h2 id="crop-title">Crop photo</h2>
          </div>
        </div>
        <div
          ref="cropStage"
          class="admin-crop-stage"
          :style="{
            aspectRatio: cropImageAspect,
            width: `min(100%, 860px, ${62 * cropImageAspect}vh)`
          }"
          @pointermove="moveCrop"
          @pointerup="endCropDrag"
          @pointercancel="endCropDrag"
          @lostpointercapture="endCropDrag"
        >
          <img
            :src="cropImageSrc"
            alt="Photo being cropped"
            draggable="false"
          />
          <svg
            class="admin-crop-overlay"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              :d="cropShadePath"
              fill="#020304"
              fill-opacity="0.58"
              fill-rule="evenodd"
            />
            <rect
              :x="cropRect.x * 1000"
              :y="cropRect.y * 1000"
              :width="cropRect.width * 1000"
              :height="cropRect.height * 1000"
              fill="none"
              stroke="white"
              stroke-width="3"
              vector-effect="non-scaling-stroke"
            />
            <path
              :d="cropGridPath"
              fill="none"
              stroke="white"
              stroke-opacity="0.82"
              stroke-width="1.5"
              vector-effect="non-scaling-stroke"
            />
            <path
              :d="cropCornerPath"
              fill="none"
              stroke="white"
              stroke-width="5"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <button
            v-for="handle in cropHandles"
            :key="handle"
            type="button"
            class="admin-crop-handle"
            :class="`handle-${handle}`"
            :style="cropHandleStyle(handle)"
            :aria-label="`Adjust crop from ${handle.replace('-', ' ')}`"
            :disabled="cropSaving"
            @pointerdown.stop="startCropResize($event, handle)"
          />
          <div
            v-if="cropSaving"
            class="admin-crop-loading"
            role="status"
            aria-live="polite"
          >
            <span class="admin-crop-spinner" aria-hidden="true" />
            <span>
              {{
                cropProgress === 'uploading'
                  ? 'Uploading image...'
                  : 'Preparing crop...'
              }}
            </span>
          </div>
        </div>
        <div class="admin-crop-actions">
          <button
            type="button"
            class="crop-cancel"
            aria-label="Cancel crop"
            title="Cancel"
            :disabled="cropSaving"
            @click="closeCrop"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
          <button
            type="button"
            class="crop-done"
            aria-label="Finish crop"
            :title="
              cropSaving
                ? cropProgress === 'uploading'
                  ? 'Uploading image'
                  : 'Preparing crop'
                : 'Done'
            "
            :disabled="cropSaving"
            @click="applyCrop"
          >
            <svg v-if="!cropSaving" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
            <span v-else class="admin-crop-spinner" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="crop-replace"
            aria-label="Change photo"
            title="Change photo"
            :disabled="cropSaving"
            @click="replaceCropPhoto"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 5.5h11.5a2 2 0 0 1 2 2V12" />
              <path d="M15 3.5 17.5 5.5 15 7.5M20 18.5H8.5a2 2 0 0 1-2-2V12" />
              <path d="m9 14.5-2.5-2.5L9 9.5" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
