<script setup lang="ts">
import { onMounted } from 'vue'
import { initPortfolio } from '~/composables/portfolio'

onMounted(async () => {
  await initPortfolio()
})
</script>

<template>
  <div>
    <canvas id="stars" />
    <div id="flash" />

    <section id="hero">
      <canvas id="hc" class="c3" />
      <div id="ht" class="htxt">
        <h1>I AM AKIRAATSUUU</h1>
        <p>I Build Digital Worlds. I Design Beyond Reality.</p>
      </div>
      <div class="scroll">Scroll to Enter the Portal</div>
    </section>

    <section id="about">
      <div class="in">
        <h2>About Me. The Man Behind The Magic.</h2>
        <div class="ab">
          <div id="pp" class="ph pp" data-y="-60">
            <div id="pm" />
            <img
              id="pimg"
              src="/images/profile.jpg"
              alt="Akiraatsuuu"
              loading="eager"
            />
            <button id="rv" class="btn sm" type="button">Reveal</button>
          </div>
          <div data-y="50">
            <p>
              Hello, I am Akiraatsuuu. I am a creative developer and designer. I
              love to turn wild ideas into real websites. I mix design, code,
              and storytelling in every project.
            </p>
            <div class="acts">
              <a class="btn" href="/docs/cv.pdf" download>Download CV</a>
              <a id="know" class="btn alt" href="#time">Get to Know About Me</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="time">
      <div id="eye" />
      <div class="in">
        <h2>My Journey Through Time</h2>
        <p class="sub">Every year opened a new door.</p>
        <div id="tl" class="tl">
          <div id="line" class="line" />
        </div>
      </div>
    </section>

    <section id="work">
      <div class="wh">
        <h2>My Work. My Realms.</h2>
        <p class="sub">Every project is a new dimension.</p>
      </div>
      <div class="wrap">
        <div id="track" class="track" />
      </div>
      <p class="content-empty" data-empty-for="work">
        Projects will appear here soon.
      </p>
    </section>

    <section id="cert">
      <div class="in">
        <h2>My Certificates. Proof of My Magic.</h2>
        <p class="sub">Click a certificate to look closer.</p>
        <div id="cg" class="cg" />
        <p class="content-empty" data-empty-for="cert">
          Certificates will appear here soon.
        </p>
      </div>
    </section>

    <section id="gal">
      <div class="in">
        <h2>Gallery. Moments From My Multiverse.</h2>
        <p class="sub">
          Step into the Mirror Dimension. Drag to look around in 360 degrees.
        </p>
        <div id="pano" class="pano"><div id="cyl" class="cyl" /></div>
        <p id="galleryHint" class="hint">
          Drag left or right. Scroll to spin the world.
        </p>
        <div id="mc" class="mc" />
        <p class="content-empty" data-empty-for="gal">
          Gallery moments will appear here soon.
        </p>
      </div>
    </section>

    <section id="film">
      <div class="film-fade" aria-hidden="true" />
      <div class="in">
        <div class="film-heading">
          <div>
            <p class="film-eyebrow">Featured story</p>
            <h2>Films from my universe.</h2>
          </div>
          <p class="sub">
            A collection of cinematic moments, visual stories, and worlds worth
            stepping into.
          </p>
        </div>

        <div id="filmFeature" />

        <div class="film-list-heading">
          <h3>My list</h3>
        </div>
        <div id="filmList" class="film-list" aria-label="Film thumbnails" />
        <p class="content-empty" data-empty-for="film">
          Films will appear here soon.
        </p>
      </div>
    </section>

    <section id="contact">
      <div class="in ct">
        <h2>Let's Open A Portal Together.</h2>
        <p class="sub" style="margin: 0 auto 2rem">
          Do you have a project? Let's talk and build something amazing.
        </p>
        <a class="btn" href="mailto:sasongkoalfauzansudirayuda@gmail.com"
          >Contact Me</a
        >
        <div class="social-links" aria-label="Social media links">
          <a
            href="https://instagram.com/alfaa_isnt_alpa"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            title="Instagram"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" class="social-dot" />
            </svg>
          </a>
          <a
            href="https://www.tiktok.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
            title="TikTok"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M15 4c.4 2.1 1.7 3.4 4 4v3c-1.5-.1-2.8-.5-4-1.3V16a5 5 0 1 1-4.4-5v3.2a2 2 0 1 0 1.4 1.9V4Z"
              />
            </svg>
          </a>
          <a
            href="https://www.linkedin.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            title="LinkedIn"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6.5 8.5H3.25V21H6.5ZM4.88 3A1.88 1.88 0 1 0 4.88 6.76 1.88 1.88 0 0 0 4.88 3ZM21 13.68c0-3.9-2.08-5.72-4.86-5.72a4.19 4.19 0 0 0-3.79 2.08V8.5H9.1V21h3.25v-6.19c0-1.63.31-3.21 2.33-3.21 1.99 0 2.02 1.86 2.02 3.31V21H20v-7.32Z"
              />
            </svg>
          </a>
          <a
            href="mailto:sasongkoalfauzansudirayuda@gmail.com"
            aria-label="Email"
            title="Email"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </a>
          <a
            href="https://github.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            title="GitHub"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.87c-2.78.61-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.58 9.58 0 0 1 12 6.82c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86v2.76c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
              />
            </svg>
          </a>
        </div>
        <form id="cf" autocomplete="on">
          <label for="fn">Name</label>
          <input id="fn" name="name" type="text" required />
          <label for="fe">Email</label>
          <input id="fe" name="email" type="email" required />
          <label for="fm">Message</label>
          <textarea id="fm" name="message" rows="4" required />
          <button class="btn" type="submit">Send Message</button>
          <p id="fs" aria-live="polite" />
        </form>
        <canvas id="cc" class="c3" />
        <div class="thanks"><h2>Thanks for coming</h2></div>
      </div>
    </section>

    <button id="top" type="button" aria-label="Back to top">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
    <button
      id="musicToggle"
      type="button"
      aria-label="Mute background music"
      aria-pressed="true"
    >
      <svg class="music-speaker-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" />
      </svg>
      <svg class="music-muted-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        <path d="m17 9 5 5m0-5-5 5" />
      </svg>
    </button>
    <audio id="backgroundMusic" preload="none" loop />
    <div id="lb"><img alt="" /></div>
  </div>
</template>
