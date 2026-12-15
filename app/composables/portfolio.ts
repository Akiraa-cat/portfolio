// @ts-nocheck
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export async function initPortfolio() {
  const I = (src) =>
    `<img src="${src}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
  const $ = (s) => document.querySelector(s)
  const cl = gsap.utils.clamp(0, 1)

  /* data */
  const TL = [
    [
      '2014—2015',
      'SD Muhammadiyah Karangkajen IV',
      'Sekolah Dasar',
      'elementary'
    ],
    ['2015—2020', 'SD Muhammadiyah Sagan', 'Sekolah Dasar', 'elementary'],
    [
      '2020—2023',
      'SMP Negeri 14 Yogyakarta',
      'Sekolah Menengah Pertama',
      'junior'
    ],
    [
      '2023—Sekarang',
      'SMK Negeri 2 Depok Sleman',
      'Sekolah Menengah Kejuruan',
      'vocational'
    ]
  ]
  let content = {
    projects: [],
    films: [],
    certificates: [],
    galleryCategories: [],
    galleries: []
  }

  try {
    const response = await fetch('/api/content')
    if (!response.ok) {
      throw new Error(`Content API returned ${response.status}.`)
    }
    content = await response.json()
  } catch (error) {
    console.error('Database content unavailable.', error)
  }

  const projects = content.projects.map((item) => [
    item.title,
    item.description,
    [item.image_1, item.image_2, item.image_3].filter(Boolean),
    item.url
  ])
  const certificates = content.certificates.map((item) => [
    item.title,
    item.image
  ])
  const galleryGroups = content.galleryCategories.map((category) => ({
    name: category.name,
    slug: category.slug,
    items: content.galleries
      .filter((item) => item.category_id === category.id)
      .map((item) => [item.image, item.title, item.height])
  }))
  const galleries = galleryGroups.flatMap((group) => group.items)
  const films = content.films

  const setEmptyState = (sectionId, isEmpty) => {
    const section = document.querySelector(`#${sectionId}`)
    const empty = document.querySelector(`[data-empty-for="${sectionId}"]`)
    section.classList.toggle('is-empty', isEmpty)
    empty?.classList.toggle('is-visible', isEmpty)
    if (sectionId === 'gal') {
      document
        .querySelector('#galleryHint')
        ?.classList.toggle('is-hidden', isEmpty)
    }
  }

  setEmptyState('work', projects.length === 0)
  setEmptyState('cert', certificates.length === 0)
  setEmptyState('gal', galleryGroups.length === 0)
  setEmptyState('film', films.length === 0)

  $('#tl').insertAdjacentHTML(
    'beforeend',
    TL.map(
      (t, i) =>
        `<div class="ti${i % 2 ? ' r' : ''}"><div class="dot"><i class="pr"></i></div><div class="tc"><div class="education-particle" data-kind="${t[3]}"><canvas aria-label="${t[1]} in dot particle 3D"></canvas></div><h3>${t[1]}</h3><p><b>${t[0]}</b><br>${t[2]}</p></div></div>`
    ).join('')
  )
  $('#track').innerHTML = projects
    .map(
      (p) =>
        `<article class="pc"><h3>${p[0]}</h3><p>${p[1]}</p><div class="pg">${p[2].map((x) => `<div class="box">${I(x)}</div>`).join('')}</div>${p[3] ? `<a class="btn" href="${p[3]}" target="_blank" rel="noopener noreferrer">View Project</a>` : ''}</article>`
    )
    .join('')
  $('#cg').innerHTML = certificates
    .map(
      (c) =>
        `<div class="cc rv"><div class="box">${I(c[1])}</div><h3>${c[0]}</h3></div>`
    )
    .join('')
  const featuredFilm = films[0]
  $('#filmFeature').innerHTML = featuredFilm
    ? `<article class="film-feature" data-url="${featuredFilm.url || ''}"><img src="${featuredFilm.landscape_image}" alt="${featuredFilm.title} landscape thumbnail"><div class="film-feature-overlay"></div><div class="film-feature-copy"><p>Original visual story</p><h3>${featuredFilm.title}</h3><span>${featuredFilm.description}</span>${featuredFilm.url ? `<a class="film-play" href="${featuredFilm.url}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>View film</a>` : `<button class="film-play" type="button" aria-label="View featured film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>View film</button>`}</div></article>`
    : ''
  $('#filmList').innerHTML = films
    .map(
      (film, index) =>
        `<article class="film-card" data-url="${film.url || ''}"><img src="${film.portrait_image}" alt="${film.title} portrait thumbnail"><div class="film-card-copy"><span>${String(index + 1).padStart(2, '0')}</span><h3>${film.title}</h3></div></article>`
    )
    .join('')
  $('#mc').innerHTML = galleryGroups
    .map(
      (group, index) =>
        `<div class="col" data-y="${index % 3 === 0 ? 40 : index % 3 === 1 ? -30 : 50}"><h3>${group.name}</h3>${group.items.length ? group.items.map((g) => `<div class="gi" style="height:${g[2]}px">${I(g[0])}<div class="cap">${g[1]}</div></div>`).join('') : '<p class="gallery-category-empty">No gallery items in this category yet.</p>'}</div>`
    )
    .join('')
  const all = galleries
  $('#cyl').innerHTML = all
    .map(
      (g, i) =>
        `<div class="pn" style="transform:rotateY(${i * 40}deg) translateZ(385px)">${I(g[0])}</div>`
    )
    .join('')

  /* black space, stars and constellations */
  const sc = $('#stars'),
    cx = sc.getContext('2d')
  let W,
    H,
    stars = []
  const CON = [
    {
      p: [
        [0.25, 0.05],
        [0.75, 0.08],
        [0.38, 0.5],
        [0.5, 0.48],
        [0.62, 0.46],
        [0.22, 0.95],
        [0.78, 0.92]
      ],
      e: [
        [0, 1],
        [0, 2],
        [1, 4],
        [2, 3],
        [3, 4],
        [2, 5],
        [4, 6]
      ],
      x: 0.12,
      y: 0.05
    },
    {
      p: [
        [0, 0.1],
        [0.2, 0.2],
        [0.38, 0.25],
        [0.52, 0.35],
        [0.55, 0.7],
        [0.9, 0.75],
        [0.92, 0.38]
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 3]
      ],
      x: 0.62,
      y: 0.38
    },
    {
      p: [
        [0, 0.2],
        [0.25, 0.8],
        [0.5, 0.4],
        [0.75, 0.85],
        [1, 0.15]
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4]
      ],
      x: 0.2,
      y: 0.7
    },
    {
      p: [
        [0.5, 0],
        [0.5, 0.4],
        [0.5, 1],
        [0.1, 0.45],
        [0.9, 0.4]
      ],
      e: [
        [0, 1],
        [1, 2],
        [3, 1],
        [1, 4]
      ],
      x: 0.7,
      y: 0.95
    },
    {
      p: [
        [0, 0.1],
        [0.1, 0.25],
        [0.2, 0.3],
        [0.3, 0.5],
        [0.4, 0.7],
        [0.55, 0.85],
        [0.7, 0.8],
        [0.8, 0.6]
      ],
      e: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7]
      ],
      x: 0.1,
      y: 1.3
    }
  ]
  function rs() {
    W = sc.width = innerWidth
    H = sc.height = innerHeight
    stars = []
    for (let i = 0; i < 420; i++) {
      const l = i % 3
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: [0.5, 0.8, 1.2][l],
        s: [0.05, 0.12, 0.25][l],
        f: 0.5 + Math.random() * 2,
        p: Math.random() * 6
      })
    }
  }
  rs()
  addEventListener('resize', rs)
  function drawStars(t) {
    cx.clearRect(0, 0, W, H)
    const y0 = scrollY
    for (const s of stars) {
      const y = (((s.y - y0 * s.s) % H) + H) % H
      cx.globalAlpha = 0.45 + 0.55 * Math.sin(t * s.f + s.p) ** 2
      cx.fillStyle = '#e8ecf5'
      cx.beginPath()
      cx.arc(s.x, y, s.r, 0, 6.3)
      cx.fill()
    }
    const VH = H * 2,
      sz = Math.min(W * 0.4, 260)
    cx.lineWidth = 1
    for (const c of CON) {
      const by = ((((c.y * VH - y0 * 0.3) % VH) + VH) % VH) - sz,
        bx = c.x * W
      const P = c.p.map((q) => [bx + q[0] * sz, by + q[1] * sz])
      cx.globalAlpha = 0.4
      cx.strokeStyle = '#bcd0ff'
      cx.beginPath()
      for (const e of c.e) {
        cx.moveTo(...P[e[0]])
        cx.lineTo(...P[e[1]])
      }
      cx.stroke()
      cx.fillStyle = '#fff'
      cx.shadowColor = '#9fc0ff'
      cx.shadowBlur = 10
      cx.globalAlpha = 1
      for (const q of P) {
        cx.beginPath()
        cx.arc(q[0], q[1], 2.2, 0, 6.3)
        cx.fill()
      }
      cx.shadowBlur = 0
    }
    cx.globalAlpha = 1
  }

  /* three.js: portal and amulet */
  const spr = (() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d'),
      r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, '#fff5d6')
    r.addColorStop(0.12, '#ffcf70')
    r.addColorStop(0.34, '#ff7a1a')
    r.addColorStop(0.68, 'rgba(255,63,0,.72)')
    r.addColorStop(1, 'rgba(255,35,0,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  })()
  const ancientGold = new THREE.MeshStandardMaterial({
    color: 0x7b5b2a,
    metalness: 0.84,
    roughness: 0.48,
    envMapIntensity: 1.55
  })
  const ancientRune = new THREE.MeshStandardMaterial({
    color: 0xd8b662,
    emissive: 0x5a3510,
    emissiveIntensity: 0.75,
    metalness: 0.72,
    roughness: 0.42
  })
  const ancientDark = new THREE.MeshStandardMaterial({
    color: 0x21170d,
    metalness: 0.7,
    roughness: 0.58,
    envMapIntensity: 1.1
  })
  function amulet() {
    const g = new THREE.Group(),
      add = (geo, m, f) => {
        const o = new THREE.Mesh(geo, m)
        f && f(o)
        g.add(o)
        return o
      }
    add(new THREE.TorusGeometry(1.08, 0.1, 12, 192), ancientGold)
    add(new THREE.TorusGeometry(0.89, 0.035, 8, 192), ancientRune)
    add(new THREE.TorusGeometry(0.72, 0.06, 10, 128), ancientDark)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.2832
      const long = i % 2 === 0
      add(
        new THREE.BoxGeometry(long ? 0.045 : 0.03, long ? 0.28 : 0.16, 0.055),
        i % 3 === 0 ? ancientRune : ancientGold,
        (o) => {
          o.position.set(Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0)
          o.rotation.z = a + 1.5708
        }
      )
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832
      add(new THREE.TetrahedronGeometry(0.1, 0), ancientRune, (o) => {
        o.position.set(Math.cos(a) * 1.31, Math.sin(a) * 1.31, 0)
        o.rotation.z = a
      })
    }
    add(
      new THREE.TorusGeometry(1.28, 0.035, 8, 96, 2.1),
      ancientRune,
      (o) => (o.rotation.z = 0.46)
    )
    add(
      new THREE.TorusGeometry(1.28, 0.035, 8, 96, 2.1),
      ancientRune,
      (o) => (o.rotation.z = 3.6)
    )
    for (const s of [-1, 1])
      add(new THREE.ConeGeometry(0.07, 0.58, 5), ancientGold, (o) => {
        o.position.set(s * 0.38, 1.42, 0)
        o.rotation.z = -s * 0.32
      })
    add(new THREE.SphereGeometry(0.48, 48, 32), ancientGold, (o) => {
      o.scale.set(1.42, 0.68, 0.38)
      o.position.z = 0.05
    })
    add(
      new THREE.SphereGeometry(0.27, 48, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x062b18,
        emissive: 0x39ff8a,
        emissiveIntensity: 1.55,
        roughness: 0.16,
        clearcoat: 1
      }),
      (o) => (o.position.z = 0.14)
    )
    add(
      new THREE.SphereGeometry(0.08, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xeafff2 }),
      (o) => (o.position.z = 0.38)
    )
    const L = new THREE.PointLight(0x39ff8a, 7, 7)
    L.position.z = 1
    g.add(L)
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: spr,
        color: 0x39ff8a,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
    halo.scale.set(3.2, 3.2, 1)
    halo.position.z = -0.15
    g.add(halo)
    return g
  }
  const portals = []
  function makePortal(cv, hero) {
    const r = new THREE.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: true
    })
    r.setPixelRatio(Math.min(devicePixelRatio, 2))
    r.toneMapping = THREE.ACESFilmicToneMapping
    const s = new THREE.Scene()
    s.environment = new THREE.PMREMGenerator(r).fromScene(
      new RoomEnvironment(),
      0.04
    ).texture
    const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100),
      pg = new THREE.Group()
    s.add(pg)
    const N = 1100,
      P = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832,
        rd = 2.2 + (Math.random() - 0.5) * 0.25
      P.set(
        [Math.cos(a) * rd, Math.sin(a) * rd, (Math.random() - 0.5) * 0.2],
        i * 3
      )
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3))
    const pm = (sz) =>
      new THREE.PointsMaterial({
        size: sz,
        map: spr,
        color: 0xff7a1a,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    pg.add(new THREE.Points(geo, pm(0.15)))
    const tor = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.032, 12, 256),
      new THREE.MeshBasicMaterial({
        color: 0xff5a00,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
    pg.add(tor)
    const runeRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.82, 0.018, 8, 256),
      new THREE.MeshBasicMaterial({
        color: 0x39ff8a,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
    pg.add(runeRing)
    const M = 320,
      Q = new Float32Array(M * 3),
      A = []
    for (let i = 0; i < M; i++)
      A.push({
        a: Math.random() * 6.28,
        v: 0.4 + Math.random(),
        d: Math.random() * 3
      })
    const qg = new THREE.BufferGeometry()
    qg.setAttribute('position', new THREE.BufferAttribute(Q, 3))
    pg.add(new THREE.Points(qg, pm(0.09)))
    let am = null
    if (hero) {
      am = amulet()
      am.position.z = 0.4
      s.add(am)
      const d = new THREE.DirectionalLight(0xffffff, 2.5)
      d.position.set(3, 4, 5)
      s.add(d)
    }
    const o = { vis: true, p: 1, spd: 1, sp: 1 }
    new IntersectionObserver((e) => (o.vis = e[0].isIntersecting)).observe(cv)
    o.draw = (t, dt) => {
      const w = cv.clientWidth,
        h = cv.clientHeight
      if (cv.width != Math.floor(w * r.getPixelRatio())) {
        r.setSize(w, h, false)
        cam.aspect = w / h
        cam.updateProjectionMatrix()
      }
      const bz = cam.aspect < 1 ? (7.5 / cam.aspect) * 0.8 : 7,
        p = o.p,
        e = cl((p - 0.4) / 0.6)
      o.sp += (o.spd - o.sp) * 0.05
      pg.rotation.z += dt * (0.35 + 0.5 * o.sp)
      const dr = hero ? cl(p / 0.25) : 1
      geo.setDrawRange(0, Math.floor(N * dr))
      tor.material.opacity = dr * 0.8
      runeRing.material.opacity = dr * 0.52
      runeRing.rotation.z = -t * 0.09
      pg.scale.setScalar(hero ? 0.45 + 0.55 * cl(p / 0.35) : 1)
      cam.position.z = bz - e * e * e * (bz + 1)
      for (let i = 0; i < M; i++) {
        const q = A[i]
        q.d += dt * q.v * (0.6 + o.sp)
        if (q.d > 3.4) q.d = 0
        const rd = 2.2 + q.d * (1 + e * 3)
        Q.set(
          [
            Math.cos(q.a) * rd,
            Math.sin(q.a) * rd,
            q.d * 0.6 * (hero ? 1 : 0.3)
          ],
          i * 3
        )
      }
      qg.attributes.position.needsUpdate = true
      qg.setDrawRange(0, Math.floor(M * dr))
      if (am) {
        const k = 1 - cl((p - 0.2) / 0.25)
        am.visible = k > 0.01
        am.scale.setScalar(Math.max(k, 0.001))
        am.rotation.y = Math.sin(t * 0.7) * 0.45 + p * 9
        am.rotation.x = Math.sin(t * 0.5) * 0.12
        am.position.y = Math.sin(t) * 0.06
      }
      r.render(s, cam)
    }
    portals.push(o)
    return o
  }
  const hp = makePortal($('#hc'), true),
    cp = makePortal($('#cc'), false)
  cp.p = 1
  $('#cc').onmouseenter = $('#cc').ontouchstart = () => (cp.spd = 9)
  $('#cc').onmouseleave = () => (cp.spd = 1)
  let lt = 0
  gsap.ticker.add(() => {
    const t = performance.now() / 1000,
      dt = Math.min(t - lt, 0.05)
    lt = t
    drawStars(t)
    for (const p of portals) if (p.vis) p.draw(t, dt)
  })

  /* particle portrait: full figure from the reference photo. Body stays still, only the head follows the cursor */
  function initPortrait() {
    const el = $('#pm'),
      box = $('#pp'),
      img = $('#pimg'),
      btn = $('#rv')
    const HD = window.HEAD,
      N = HD.n,
      NH = HD.nh,
      SC = 4.9 / HD.h
    const PVX = (HD.px - HD.w / 2) * SC,
      PVY = -(HD.py - HD.h / 2) * SC
    const dec = (s, T) => {
      const b = atob(s),
        u = new Uint8Array(b.length)
      for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i)
      return new T(u.buffer)
    }
    const rng = (s) => () => {
      s |= 0
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    function build() {
      const X = dec(HD.x, Uint16Array),
        Y = dec(HD.y, Uint16Array),
        T = dec(HD.t, Uint8Array),
        F = dec(HD.f, Uint8Array),
        WV = dec(HD.wv, Uint8Array),
        E = dec(HD.e, Uint8Array)
      const r = rng(3),
        mk = (n) => ({
          pos: new Float32Array(n * 3),
          col: new Float32Array(n * 3),
          rd: new Float32Array(n * 3),
          sz: new Float32Array(n),
          hw: new Float32Array(n)
        }),
        H = mk(NH),
        B = mk(N - NH),
        fc = HD.fc
      for (let i = 0; i < N; i++) {
        const hd = i < NH,
          D = hd ? H : B,
          k = hd ? i : i - NH
        const px = (X[i] / 65535) * HD.w,
          py = (Y[i] / 65535) * HD.h,
          ed = E[i] / 2
        let t = T[i] / 255,
          z
        if (hd) {
          const nx = (px - fc[0]) / fc[2],
            ny = (py - fc[1]) / fc[3],
            r2 = nx * nx + ny * ny,
            cx2 = (px - HD.cr[0]) / HD.cr[2],
            cy2 = (py - HD.cr[1]) / HD.cr[3],
            c2 = cx2 * cx2 + cy2 * cy2,
            dx = (px - HD.ns[0]) / 38,
            dy = (py - HD.ns[1]) / 52
          z =
            50 * (1 - Math.exp(-ed / 30)) +
            (r2 < 1 ? Math.sqrt(1 - r2) * 95 : 0) +
            (c2 < 1 ? Math.sqrt(1 - c2) * 85 : 0) +
            34 * Math.exp(-(dx * dx + dy * dy) / 2) +
            22
        } else z = 26 * (1 - Math.exp(-ed / 55))
        z += (r() - 0.5) * 6
        if (r() < 0.3) {
          z -= 15 + r() * (hd ? 85 : 45)
          t *= 0.65
        }
        const wx = (px - HD.w / 2) * SC,
          wy = -(py - HD.h / 2) * SC,
          wz = z * SC
        D.pos.set(hd ? [wx - PVX, wy - PVY, wz] : [wx, wy, wz], k * 3)
        const b = (0.55 + 0.8 * (hd ? t : Math.min(t, 0.6))) * (hd ? 1 : 0.8),
          hair = F[i] & 1
        D.hw[k] = hd ? WV[i] / 255 : 0
        D.col.set(
          hair
            ? [b, b * (0.7 + 0.2 * t), b * (0.36 + 0.25 * t)]
            : [b, (0.3 + 0.24 * t) * b, 0],
          k * 3
        )
        D.rd.set([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], k * 3)
        D.sz[k] = 1 + t * 1.2 + r() * 0.6
      }
      return { H, B }
    }
    const data = build()
    const ren = new THREE.WebGLRenderer({ antialias: false, alpha: true })
    ren.setPixelRatio(Math.min(devicePixelRatio, 2))
    el.appendChild(ren.domElement)
    const scene = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(35, 1, 0.1, 50),
      hg = new THREE.Group()
    scene.add(hg)
    hg.position.set(PVX, PVY, 0)
    const shared = {
      uA: { value: 0 },
      uD: { value: 0 },
      uT: { value: 0 },
      uPush: { value: 0 },
      uPR: { value: 1 }
    }
    const UB = {
        ...shared,
        uSw: { value: new THREE.Vector3() },
        uM: { value: new THREE.Vector3(99, 99, 0) }
      },
      UH = {
        ...shared,
        uSw: { value: new THREE.Vector3() },
        uM: { value: new THREE.Vector3(99, 99, 0) }
      }
    const hs = { x: 0, y: 0, vx: 0, vy: 0 }
    const VS = `attribute vec3 aColor,aRand;attribute float aSize,aHair;uniform float uA,uD,uT,uPR,uPush;uniform vec3 uM,uSw;varying vec3 vC;varying float vA;
  void main(){float dl=(aRand.z*.5+.5)*.5;float a=smoothstep(0.,1.,clamp((uA-dl)/.5,0.,1.));
  vec3 p=mix(aRand*vec3(7.,6.,5.),position,a);p+=aRand*.014*sin(uT*1.6+aRand.x*20.);
  float hw=aHair*pow(smoothstep(3.6,-.2,position.y),1.2);float ph=aRand.x*3.+position.y*2.2;float fl=.028+.05*min(1.,length(uSw.xy));p.x+=uSw.x*hw*.9+sin(uT*1.9+ph)*fl*hw;p.y+=uSw.y*hw*.7-abs(uSw.x)*hw*.22+cos(uT*1.5+ph)*fl*.5*hw;p.z-=abs(uSw.x)*hw*.35+sin(uT*1.3+ph)*fl*.6*hw;vec2 dv=p.xy-uM.xy;float f=smoothstep(.9,0.,length(dv))*uPush;p.xy+=normalize(dv+1e-4)*f*.8;p.z+=f*.7*aRand.y;
  p+=aRand*uD*3.+vec3(0.,uD*uD*1.5,0.);vC=aColor;vA=(1.-smoothstep(.2,1.,uD))*(.35+.65*a);
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=aSize*uPR*12./-mv.z;gl_Position=projectionMatrix*mv;}`
    const FS = `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC*1.15,smoothstep(.5,.05,d)*vA);}`
    const mkPts = (D, u) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(D.pos, 3))
      g.setAttribute('aColor', new THREE.BufferAttribute(D.col, 3))
      g.setAttribute('aRand', new THREE.BufferAttribute(D.rd, 3))
      g.setAttribute('aSize', new THREE.BufferAttribute(D.sz, 1))
      g.setAttribute('aHair', new THREE.BufferAttribute(D.hw, 1))
      const p = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          uniforms: u,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: VS,
          fragmentShader: FS
        })
      )
      p.frustumCulled = false
      return p
    }
    const ptsB = mkPts(data.B, UB),
      ptsH = mkPts(data.H, UH)
    scene.add(ptsB)
    hg.add(ptsH)
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      ren.setSize(w, h)
      cam.aspect = w / h
      shared.uPR.value = ren.getPixelRatio() * Math.max(h / 700, 0.8)
      const t = Math.tan((17.5 * Math.PI) / 180) * 2
      cam.position.z = Math.max(4.9 / t / 0.86, 3.7 / (t * cam.aspect) / 0.92)
      cam.updateProjectionMatrix()
    }
    new ResizeObserver(resize).observe(el)
    resize()
    const m = { x: 0, y: 0, last: -9e9, hover: false }
    let rot = { x: 0, y: 0 },
      par = { x: 0, y: 0 },
      idle = { x: 0, y: 0, next: 0 },
      rev = false,
      dis = 0,
      vis = false,
      loaded = false
    const mv = (e) => {
      const b = el.getBoundingClientRect(),
        cl2 = (v) => Math.max(-1, Math.min(1, v))
      m.x = cl2(((e.clientX - b.left) / b.width) * 2 - 1)
      m.y = cl2(((e.clientY - b.top) / b.height) * 2 - 1)
      m.last = performance.now()
      m.hover =
        e.clientX >= b.left &&
        e.clientX <= b.right &&
        e.clientY >= b.top &&
        e.clientY <= b.bottom
    }
    addEventListener('pointermove', mv)
    addEventListener('pointerdown', mv)
    new IntersectionObserver((e) => {
      vis = e[0].isIntersecting
      if (vis) loaded = true
    }).observe(box)
    btn.onclick = () => {
      rev = !rev
      btn.textContent = rev ? 'Particles' : 'Reveal'
      img.style.transitionDelay = rev ? '.7s' : '0s'
      img.style.opacity = rev ? 1 : 0
    }
    const ray = new THREE.Raycaster(),
      plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      hit = new THREE.Vector3(),
      v2 = new THREE.Vector2(),
      wm = new THREE.Vector3(99, 99, 0)
    let prev = performance.now()
    gsap.ticker.add(() => {
      const now = performance.now(),
        dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      if (!vis) return
      const k = 1 - Math.pow(0.001, dt * 1.2)
      shared.uT.value = now / 1000
      if (loaded) shared.uA.value = Math.min(1, shared.uA.value + dt / 2.8)
      const idl = now - m.last > 3000
      let tx, ty
      if (idl) {
        if (now > idle.next) {
          idle.x = (Math.random() - 0.5) * 1.1
          idle.y = (Math.random() - 0.5) * 0.7
          idle.next = now + 1800 + Math.random() * 1800
        }
        tx = idle.x
        ty = idle.y
      } else {
        tx = m.x
        ty = m.y
      }
      rot.y += (tx * 0.5 - rot.y) * k
      rot.x += (ty * 0.3 - rot.x) * k
      par.x += (tx * 0.06 - par.x) * k
      par.y += (-ty * 0.04 - par.y) * k
      hs.vx += ((rot.y - hs.x) * 26 - hs.vx * 3.4) * dt
      hs.x += hs.vx * dt
      hs.vy += ((rot.x - hs.y) * 26 - hs.vy * 3.4) * dt
      hs.y += hs.vy * dt
      UH.uSw.value.set(
        -(rot.y - hs.x) * 2.6 - hs.vx * 0.12,
        (rot.x - hs.y) * 2.6 + hs.vy * 0.12,
        0
      )
      hg.position.set(PVX + par.x, PVY + par.y, 0)
      hg.rotation.set(rot.x, rot.y, -rot.y * 0.12)
      v2.set(m.x, -m.y)
      ray.setFromCamera(v2, cam)
      if (ray.ray.intersectPlane(plane, hit)) {
        const q = Math.min(1, k * 2.2)
        wm.x += (hit.x - wm.x) * q
        wm.y += (hit.y - wm.y) * q
        UB.uM.value.copy(wm)
        UH.uM.value.set(wm.x - PVX, wm.y - PVY, 0)
      }
      shared.uPush.value +=
        ((m.hover && !idl && !rev ? 1 : 0) - shared.uPush.value) *
        Math.min(1, dt * 6)
      dis += ((rev ? 1 : 0) - dis) * Math.min(1, dt * 2.6)
      shared.uD.value = dis < 0.002 ? 0 : dis > 0.998 ? 1 : dis
      img.style.transform = `perspective(900px) rotateY(${rot.y * 5}deg) rotateX(${-rot.x * 5}deg)`
      ren.render(scene, cam)
    })
  }
  initPortrait()

  const backgroundMusic = $('#backgroundMusic')
  const musicToggle = $('#musicToggle')
  backgroundMusic.volume = 0.18
  backgroundMusic.src = '/music/lofi.mp3'

  const syncMusicButton = () => {
    const isMuted = backgroundMusic.muted
    musicToggle.classList.toggle('is-muted', isMuted)
    musicToggle.setAttribute('aria-pressed', String(!isMuted))
    musicToggle.setAttribute(
      'aria-label',
      isMuted ? 'Unmute background music' : 'Mute background music'
    )
  }

  const playMusic = async () => {
    try {
      await backgroundMusic.play()
    } catch {
      syncMusicButton()
    }
    syncMusicButton()
  }

  musicToggle.onclick = () => {
    backgroundMusic.muted = !backgroundMusic.muted
    if (backgroundMusic.paused) playMusic()
    syncMusicButton()
  }

  const startMusicOnInteraction = () => {
    playMusic()
    removeEventListener('pointerdown', startMusicOnInteraction)
    removeEventListener('keydown', startMusicOnInteraction)
  }
  addEventListener('pointerdown', startMusicOnInteraction, { once: true })
  addEventListener('keydown', startMusicOnInteraction, { once: true })
  backgroundMusic.addEventListener('volumechange', syncMusicButton)
  syncMusicButton()

  /* motion */
  gsap.registerPlugin(ScrollTrigger)

  function initEducationScene() {
    return
    const canvas = $('#educationCanvas')
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x020509, 0.055)
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80)
    camera.position.set(0, 2.1, 15)
    camera.lookAt(0, -0.2, 0)

    scene.add(new THREE.HemisphereLight(0xbfd7ff, 0x07110b, 1.7))
    const keyLight = new THREE.DirectionalLight(0xfff1c8, 3.2)
    keyLight.position.set(-5, 8, 7)
    scene.add(keyLight)
    const rimLight = new THREE.PointLight(0x39ff8a, 18, 18)
    rimLight.position.set(5, 1, 5)
    scene.add(rimLight)

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.6, 0.18, 64),
      new THREE.MeshStandardMaterial({
        color: 0x07120f,
        roughness: 0.72,
        metalness: 0.18
      })
    )
    floor.position.y = -3.42
    scene.add(floor)

    const buildings = []
    const dotGeometry = new THREE.BufferGeometry()
    const dotMaterial = new THREE.PointsMaterial({
      size: 0.055,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })

    const createBuilding = (kind, rotation) => {
      const positions = []
      const colors = []
      const addVoxel = (cx, cy, cz, sx, sy, sz, color, density = 0.48) => {
        const step = 0.23
        for (let x = -sx / 2; x <= sx / 2; x += step) {
          for (let y = -sy / 2; y <= sy / 2; y += step) {
            for (let z = -sz / 2; z <= sz / 2; z += step) {
              if (Math.random() > density) continue
              const edge =
                Math.abs(x) > sx / 2 - step ||
                Math.abs(y) > sy / 2 - step ||
                Math.abs(z) > sz / 2 - step
              if (!edge && Math.random() > 0.18) continue
              positions.push(cx + x, cy + y, cz + z)
              const tint = new THREE.Color(color)
              tint.offsetHSL(0, 0, (Math.random() - 0.5) * 0.16)
              colors.push(tint.r, tint.g, tint.b)
            }
          }
        }
      }

      if (kind === 'elementary') {
        addVoxel(0, -1.55, 0, 5.8, 2.7, 2.4, 0xe8c777, 0.55)
        addVoxel(-1.55, -0.15, 0, 2.6, 2.5, 2.2, 0x39ff8a, 0.5)
        addVoxel(1.55, -0.15, 0, 2.6, 2.5, 2.2, 0x39ff8a, 0.5)
        addVoxel(0, 1.05, 0, 1.8, 1.2, 1.8, 0xff7a1a, 0.58)
        addVoxel(0, 2.08, 0, 0.9, 1.1, 0.9, 0xe8ecf5, 0.65)
      } else if (kind === 'junior') {
        addVoxel(-2.1, -1.55, 0, 2.8, 3.2, 2.4, 0xe8c777, 0.5)
        addVoxel(2.1, -1.55, 0, 2.8, 3.2, 2.4, 0xe8c777, 0.5)
        addVoxel(0, -1.15, 0, 1.55, 4.1, 2.8, 0x39ff8a, 0.52)
        addVoxel(0, 1.45, 0, 1.55, 1.2, 2.8, 0xff7a1a, 0.58)
        addVoxel(0, 2.55, 0, 0.8, 1.1, 1.2, 0xe8ecf5, 0.62)
      } else {
        addVoxel(-2.65, -1.55, 0, 2.35, 3.2, 2.7, 0xe8c777, 0.5)
        addVoxel(0, -1.35, 0, 2.8, 3.7, 3.1, 0x39ff8a, 0.52)
        addVoxel(2.65, -1.55, 0, 2.35, 3.2, 2.7, 0xe8c777, 0.5)
        addVoxel(3.15, 0.25, 0, 0.72, 3.2, 0.72, 0xff7a1a, 0.62)
        addVoxel(3.15, 2.25, 0, 1.05, 0.72, 1.05, 0xe8ecf5, 0.68)
      }

      const geometry = dotGeometry.clone()
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
      )
      geometry.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(colors, 3)
      )
      const material = dotMaterial.clone()
      const group = new THREE.Group()
      const points = new THREE.Points(geometry, material)
      points.userData.basePositions = Float32Array.from(positions)
      group.add(points)
      group.rotation.y = rotation
      group.visible = false
      scene.add(group)
      return { group, points, reveal: 0 }
    }

    buildings.push(
      createBuilding('elementary', -0.18),
      createBuilding('junior', 0.12),
      createBuilding('vocational', -0.08)
    )

    const year = $('#educationYear'),
      name = $('#educationName'),
      level = $('#educationLevel'),
      description = $('#educationDescription'),
      current = $('#educationCurrent')
    const shell = document.querySelector('.education-shell')
    const timelineLine = document.querySelector('.education-line')
    const nodes = [...document.querySelectorAll('.education-node')]
    let activeStage = -1

    nodes.forEach((node) =>
      node.addEventListener('click', () => {
        const stage = Number(node.dataset.stage)
        const target = stage / (education.length - 1)
        const trigger = ScrollTrigger.getById('education-progress')
        if (trigger) {
          lenisI.scrollTo(
            trigger.start + target * (trigger.end - trigger.start),
            {
              duration: 1.4
            }
          )
        }
      })
    )

    const type = (target, progress) =>
      target.slice(0, Math.floor(target.length * progress))

    const resize = () => {
      const width = canvas.clientWidth,
        height = canvas.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    new ResizeObserver(resize).observe(canvas)
    resize()

    const state = { progress: 0 }
    ScrollTrigger.create({
      id: 'education-progress',
      trigger: '#time',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      onUpdate: (self) => (state.progress = self.progress)
    })

    gsap.ticker.add(() => {
      const progress = state.progress
      const stage = Math.min(education.length - 1, Math.floor(progress * 3))
      const local = progress === 1 ? 1 : progress * 3 - stage
      const typing = cl((local - 0.06) / 0.42)

      if (stage !== activeStage) {
        activeStage = stage
        shell.classList.remove('stage-0', 'stage-1', 'stage-2')
        shell.classList.add(`stage-${stage}`)
        year.textContent = education[stage][0]
        level.textContent = education[stage][2]
        current.textContent = String(stage + 1).padStart(2, '0')
        nodes.forEach((node, index) =>
          node.classList.toggle('is-active', index === stage)
        )
      }

      timelineLine.style.transform = `scaleY(${cl(progress * 1.08)})`

      name.textContent = type(education[stage][1], typing)
      description.textContent = type(education[stage][3], typing)

      buildings.forEach((building, index) => {
        const target = index === stage ? 1 : 0
        building.reveal += (target - building.reveal) * 0.09
        building.group.visible = building.reveal > 0.015
        const buildProgress = index === stage ? cl((local - 0.02) / 0.72) : 0
        building.group.scale.set(
          0.86 + building.reveal * 0.14,
          Math.max(0.001, buildProgress),
          0.86 + building.reveal * 0.14
        )
        building.group.position.y =
          -3.2 + (1 - buildProgress) * 3.1 + (index - stage) * 0.05
        building.group.rotation.z = (index - stage) * 0.025
        building.points.material.opacity = building.reveal * 0.92
        building.points.material.size =
          0.045 + Math.sin(progress * Math.PI * 4) * 0.006
      })

      camera.position.x = Math.sin(progress * Math.PI * 2) * 0.45
      camera.position.y = 2.1 + Math.sin(progress * Math.PI) * 0.35
      camera.lookAt(0, -0.2, 0)
      renderer.render(scene, camera)
    })
  }

  function initEducationParticles() {
    const addVoxel = (positions, colors, cx, cy, cz, sx, sy, sz, color) => {
      const step = 0.27
      for (let x = -sx / 2; x <= sx / 2; x += step) {
        for (let y = -sy / 2; y <= sy / 2; y += step) {
          for (let z = -sz / 2; z <= sz / 2; z += step) {
            const edge =
              Math.abs(x) > sx / 2 - step ||
              Math.abs(y) > sy / 2 - step ||
              Math.abs(z) > sz / 2 - step
            if (!edge && Math.random() > 0.16) continue
            if (Math.random() > 0.72) continue
            positions.push(cx + x, cy + y, cz + z)
            const tint = new THREE.Color(color)
            tint.offsetHSL(0, 0, (Math.random() - 0.5) * 0.18)
            colors.push(tint.r, tint.g, tint.b)
          }
        }
      }
    }

    const buildPositions = (kind) => {
      const positions = [],
        colors = []
      if (kind === 'elementary') {
        addVoxel(positions, colors, 0, -1.35, 0, 4.2, 1.8, 1.8, 0xffcc66)
        addVoxel(positions, colors, -1.15, -0.25, 0, 1.8, 1.7, 1.6, 0x5cffaa)
        addVoxel(positions, colors, 1.15, -0.25, 0, 1.8, 1.7, 1.6, 0x5cffaa)
        addVoxel(positions, colors, 0, 0.75, 0, 0.65, 0.65, 0.65, 0xffffff)
      } else if (kind === 'junior') {
        addVoxel(positions, colors, -1.9, -1.35, 0, 2.6, 3, 2.2, 0xffcc66)
        addVoxel(positions, colors, 1.9, -1.35, 0, 2.6, 3, 2.2, 0xffcc66)
        addVoxel(positions, colors, 0, -0.95, 0, 1.4, 3.8, 2.5, 0x5cffaa)
        addVoxel(positions, colors, 0, 1.45, 0, 1.4, 1.1, 2.5, 0xff8a32)
        addVoxel(positions, colors, 0, 2.45, 0, 0.7, 0.9, 1.1, 0xffffff)
      } else {
        addVoxel(positions, colors, -2.4, -1.35, 0, 2.1, 3, 2.4, 0xffcc66)
        addVoxel(positions, colors, 0, -1.15, 0, 2.6, 3.5, 2.8, 0x5cffaa)
        addVoxel(positions, colors, 2.4, -1.35, 0, 2.1, 3, 2.4, 0xffcc66)
        addVoxel(positions, colors, 2.9, 0.25, 0, 0.65, 3.1, 0.65, 0xff8a32)
        addVoxel(positions, colors, 2.9, 2.15, 0, 0.95, 0.65, 0.95, 0xffffff)
      }
      return { positions, colors }
    }

    const scenes = [...document.querySelectorAll('.education-particle')].map(
      (container) => {
        const canvas = container.querySelector('canvas')
        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true
        })
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.outputColorSpace = THREE.SRGBColorSpace

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40)
        camera.position.set(0, 0.1, 10)
        camera.lookAt(0, 0, 0)

        const { positions, colors } = buildPositions(container.dataset.kind)
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(positions, 3)
        )
        geometry.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(colors, 3)
        )
        const material = new THREE.PointsMaterial({
          size: 0.075,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 1,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
        const points = new THREE.Points(geometry, material)
        points.rotation.y = container.dataset.kind === 'junior' ? 0.12 : -0.08
        scene.add(points)

        const resize = () => {
          const width = container.clientWidth,
            height = container.clientHeight
          if (!width || !height) return
          renderer.setSize(width, height, false)
          camera.aspect = width / height
          camera.updateProjectionMatrix()
        }
        new ResizeObserver(resize).observe(container)
        resize()

        return { renderer, scene, camera, points, container }
      }
    )

    gsap.ticker.add(() => {
      const time = performance.now() / 1000
      scenes.forEach(({ renderer, scene, camera, points, container }) => {
        if (
          container.getBoundingClientRect().bottom < 0 ||
          container.getBoundingClientRect().top > innerHeight
        )
          return
        points.rotation.y +=
          (container.dataset.kind === 'junior' ? 0.12 : -0.08) * 0.002
        points.position.y = Math.sin(time * 0.7) * 0.035
        renderer.render(scene, camera)
      })
    })
  }

  initEducationParticles()

  const lenisI = new Lenis({ lerp: 0.08 })
  lenisI.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenisI.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  gsap.to('#eye', { rotation: 360, duration: 90, repeat: -1, ease: 'none' })

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: '+=260%',
      pin: true,
      scrub: 2.5
    }
  })
  tl.to({}, { duration: 1 }, 0).to(
    '#ht',
    { scale: 0.55, opacity: 0, ease: 'none', duration: 0.5 },
    0
  )
  const fl = $('#flash'),
    hst = tl.scrollTrigger
  gsap.ticker.add(() => {
    const p = tl.progress()
    hp.p = p
    const y = hst.scroll(),
      up = cl((p - 0.85) / 0.15),
      dn = 1 - cl((y - hst.end) / (innerHeight * 0.9))
    fl.style.opacity = y >= hst.end ? Math.min(up, dn) : up
  })

  gsap.fromTo(
    '#line',
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '#tl',
        start: 'top 70%',
        end: 'bottom 70%',
        scrub: true
      }
    }
  )

  document.querySelectorAll('[data-y]').forEach((e) => {
    const v = +e.dataset.y * (innerWidth < 800 ? 0.4 : 1)
    gsap.fromTo(
      e,
      { y: -v },
      {
        y: v,
        ease: 'none',
        scrollTrigger: {
          trigger: e.parentElement,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      }
    )
  })
  const tr = $('#track')
  const wt = gsap.timeline({
    scrollTrigger: {
      trigger: '#work',
      start: 'top top',
      end: () => '+=' + (tr.scrollWidth - innerWidth + innerHeight * 0.5),
      pin: true,
      scrub: 1.5,
      invalidateOnRefresh: true
    }
  })
  wt.to(
    tr,
    { x: () => -(tr.scrollWidth - innerWidth), ease: 'none', duration: 1 },
    0
  )
  document
    .querySelectorAll('.pg .box')
    .forEach((b, i) =>
      wt.to(
        b.querySelector('img'),
        { x: [-40, -120, -220][i % 3], ease: 'none', duration: 1 },
        0
      )
    )
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          const t = e.target
          t.style.transitionDelay = (t.dataset.d || 0) * 0.15 + 's'
          t.classList.add('in')
          setTimeout(() => (t.style.transitionDelay = ''), 1600)
          io.unobserve(t)
        }
      }),
    { threshold: 0.12 }
  )
  document.querySelectorAll('.rv').forEach((t, i) => {
    t.dataset.d = t.classList.contains('cc') ? i % 3 : 0
    io.observe(t)
  })
  setTimeout(
    () =>
      document.querySelectorAll('.rv:not(.in)').forEach((t) => {
        if (t.getBoundingClientRect().top < innerHeight * 1.5)
          t.classList.add('in')
      }),
    5000
  )
  document.querySelectorAll('.ti').forEach((t) => {
    const c = t.querySelector('.tc'),
      r = t.querySelector('.pr')
    const a = gsap
      .timeline({ paused: true })
      .fromTo(
        c,
        {
          scale: 0.02,
          opacity: 0,
          rotation: t.classList.contains('r') ? 10 : -10,
          filter: 'blur(10px)'
        },
        {
          scale: 1,
          opacity: 1,
          rotation: 0,
          filter: 'blur(0px)',
          duration: 1.3,
          ease: 'power3.out'
        },
        0.1
      )
      .fromTo(
        r,
        { scale: 0.3, opacity: 1 },
        { scale: 4.5, opacity: 0, duration: 1.1, ease: 'power2.out' },
        0
      )
    new IntersectionObserver(
      (es) =>
        es.forEach((e) =>
          e.isIntersecting ? a.timeScale(1).play() : a.timeScale(1.6).reverse()
        ),
      { threshold: 0.3 }
    ).observe(t)
  })
  addEventListener('load', () => ScrollTrigger.refresh())
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh())

  /* 360 mirror dimension */
  let rot = 0,
    vel = 0,
    drag = false,
    lx = 0
  const cyl = $('#cyl'),
    pano = $('#pano')
  pano.onpointerdown = (e) => {
    drag = true
    lx = e.clientX
    pano.style.cursor = 'grabbing'
  }
  addEventListener('pointerup', () => {
    drag = false
    pano.style.cursor = 'grab'
  })
  addEventListener('pointermove', (e) => {
    if (drag) {
      vel = (e.clientX - lx) * 0.25
      rot += vel
      lx = e.clientX
    }
  })
  ScrollTrigger.create({
    trigger: '#pano',
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (s) => (rot += s.getVelocity() * 0.003)
  })
  gsap.ticker.add(() => {
    if (!drag) rot += 0.08
    cyl.style.transform = `rotateX(-4deg) rotateY(${rot}deg)`
  })

  $('#know').onclick = (e) => {
    e.preventDefault()
    lenisI.scrollTo('#time', { duration: 2 })
  }
  $('#cf').onsubmit = (e) => {
    e.preventDefault()
    const f = e.target,
      n = $('#fn').value.trim(),
      m = $('#fe').value.trim(),
      t = $('#fm').value.trim()
    location.href =
      'mailto:sasongkoalfauzansudirayuda@gmail.com?subject=' +
      encodeURIComponent('Message from ' + n) +
      '&body=' +
      encodeURIComponent(t + '\n\nFrom: ' + n + ' (' + m + ')')
    $('#fs').textContent = 'Opening your email app. Press send there to finish.'
  }
  const tp = $('#top')
  addEventListener('scroll', () =>
    tp.classList.toggle('on', scrollY > innerHeight * 0.6)
  )
  tp.onclick = () => lenisI.scrollTo(0, { duration: 2 })
  const lb = $('#lb')
  const filmFeature = document.querySelector('.film-feature')
  if (filmFeature) {
    filmFeature.addEventListener('click', (event) => {
      if (event.target.closest('.film-play')) {
        lb.querySelector('img').src = filmFeature.querySelector('img').src
        lb.style.display = 'flex'
      }
    })
  }
  document.querySelectorAll('.cc,.gi').forEach(
    (c) =>
      (c.onclick = () => {
        lb.querySelector('img').src = c.querySelector('img').src
        lb.style.display = 'flex'
      })
  )
  lb.onclick = () => (lb.style.display = 'none')
}
