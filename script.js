const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');
const supabaseSettings = window.YBT_SUPABASE_CONFIG || {};
const supabaseReady = Boolean(
  window.supabase?.createClient &&
  supabaseSettings.url &&
  supabaseSettings.publishableKey &&
  !supabaseSettings.url.includes('YOUR_PROJECT_REF') &&
  !supabaseSettings.publishableKey.includes('YOUR_SUPABASE')
);
const supabaseClient = supabaseReady
  ? window.supabase.createClient(supabaseSettings.url, supabaseSettings.publishableKey)
  : null;

const updateHeader = () => {
  header.classList.toggle('scrolled', window.scrollY > 20);
};

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

menuToggle?.addEventListener('click', () => {
  const open = siteNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

siteNav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    siteNav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  });
});

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const consultationForm = document.querySelector('#consultation-form');
consultationForm?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const submitButton = consultationForm.querySelector('button[type="submit"]');
  const successMessage = consultationForm.querySelector('.form-success');
  const errorMessage = consultationForm.querySelector('.form-error');
  const originalButtonText = submitButton?.innerHTML;
  const formData = new FormData(consultationForm);

  successMessage?.classList.remove('visible');
  errorMessage?.classList.remove('visible');

  const leadData = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    service: String(formData.get('service') || '').trim() || null,
    message: String(formData.get('message') || '').trim() || null,
    source: 'website'
  };

  if (!leadData.name || !leadData.email) {
    if (errorMessage) {
      errorMessage.textContent = 'Please fill out your name and email address to book a call.';
      errorMessage.classList.add('visible');
    }
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.innerHTML = 'Booking your call…';
  }

  let saveSuccess = false;
  let lastError = null;

  if (supabaseClient) {
    try {
      const { error } = await supabaseClient
        .from(supabaseSettings.table || 'consultation_leads')
        .insert(leadData);
      if (!error) {
        saveSuccess = true;
      } else {
        lastError = error;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (!saveSuccess && supabaseSettings.url && supabaseSettings.publishableKey) {
    try {
      const endpoint = `${supabaseSettings.url.replace(/\/$/, '')}/rest/v1/${supabaseSettings.table || 'consultation_leads'}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'apikey': supabaseSettings.publishableKey,
          'Authorization': `Bearer ${supabaseSettings.publishableKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(leadData)
      });

      if (response.ok) {
        saveSuccess = true;
      } else {
        const errorText = await response.text();
        console.error('Supabase REST insertion error:', response.status, errorText);
      }
    } catch (err) {
      console.error('Supabase REST network error:', err);
    }
  }

  if (saveSuccess) {
    consultationForm.reset();
    if (successMessage) {
      successMessage.textContent = 'Thanks — your strategy call request has been saved to Supabase! We’ll be in touch shortly.';
      successMessage.classList.add('visible');
    }
  } else {
    console.error('Failed to submit consultation lead:', lastError);
    if (errorMessage) {
      errorMessage.textContent = 'We couldn’t send your request just now. Please verify your Supabase URL & Key in supabase-config.js.';
      errorMessage.classList.add('visible');
    }
  }

  if (submitButton) {
    submitButton.disabled = false;
    submitButton.innerHTML = originalButtonText;
  }
});

const newsletterForm = document.querySelector('.newsletter-form');
newsletterForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  newsletterForm.reset();
  newsletterForm.parentElement.querySelector('.newsletter-success')?.classList.add('visible');
});

const scrollMarqueeRows = document.querySelectorAll('[data-marquee-row]');
const scrollCopyTarget = document.querySelector('.about-lede');
const magnetTargets = document.querySelectorAll('.nav-cta, .button-primary, .button-light');
let motionFrame = 0;

const clampMotion = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const prepareScrollCopy = () => {
  if (!scrollCopyTarget || scrollCopyTarget.dataset.charactersReady === 'true') return;
  const copy = scrollCopyTarget.textContent.trim();
  scrollCopyTarget.textContent = '';
  Array.from(copy).forEach((character) => {
    const characterNode = document.createElement('span');
    characterNode.textContent = character === ' ' ? '\u00a0' : character;
    scrollCopyTarget.appendChild(characterNode);
  });
  scrollCopyTarget.dataset.charactersReady = 'true';
};

const updateReferenceMotion = () => {
  motionFrame = 0;
  const marquee = document.querySelector('.scroll-marquee-section');
  if (marquee && scrollMarqueeRows.length) {
    const marqueeRect = marquee.getBoundingClientRect();
    const scrollDistance = window.innerHeight - marqueeRect.top;
    const progress = clampMotion(scrollDistance / (window.innerHeight + marqueeRect.height));

    scrollMarqueeRows.forEach((row) => {
      const isReverse = row.dataset.marqueeRow === 'reverse';
      const shift = isReverse ? progress * -140 : progress * 140;
      row.style.transform = `translate3d(${shift}px, 0, 0)`;
    });
  }

  if (scrollCopyTarget) {
    const characters = scrollCopyTarget.querySelectorAll('span');
    const copyTop = scrollCopyTarget.getBoundingClientRect().top;
    const progress = clampMotion((window.innerHeight * 0.82 - copyTop) / (window.innerHeight * 0.72));
    characters.forEach((character, index) => {
      const revealPoint = (index / Math.max(characters.length - 1, 1)) * 0.76;
      character.style.opacity = String(0.2 + clampMotion((progress - revealPoint) * 5) * 0.8);
    });
  }
};

const requestReferenceMotion = () => {
  if (!motionFrame) motionFrame = window.requestAnimationFrame(updateReferenceMotion);
};

prepareScrollCopy();
window.addEventListener('scroll', requestReferenceMotion, { passive: true });
window.addEventListener('resize', requestReferenceMotion, { passive: true });
requestReferenceMotion();

magnetTargets.forEach((target) => {
  target.addEventListener('pointermove', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = target.getBoundingClientRect();
    const distanceX = event.clientX - (bounds.left + bounds.width / 2);
    const distanceY = event.clientY - (bounds.top + bounds.height / 2);
    const padding = 80;
    const outside = event.clientX < bounds.left - padding || event.clientX > bounds.right + padding || event.clientY < bounds.top - padding || event.clientY > bounds.bottom + padding;
    if (outside) return;
    target.style.willChange = 'transform';
    target.style.transform = `translate3d(${distanceX / 14}px, ${distanceY / 14}px, 0)`;
  });
  target.addEventListener('pointerleave', () => {
    target.style.transform = '';
    target.style.willChange = '';
  });
});

const hoverCards = document.querySelectorAll('.service-card, .case-card, .testimonial-card, .price-card, .process-step, .marquee-tile');
hoverCards.forEach((card) => {
  card.addEventListener('pointermove', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
    card.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
  });
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--pointer-x');
    card.style.removeProperty('--pointer-y');
  });
});

/* Interactive Scroll-Based Particle Mesh & Parallax Background System */
const heroCanvas = document.getElementById('hero-particles-canvas');
if (heroCanvas) {
  const ctx = heroCanvas.getContext('2d');
  const heroSection = document.querySelector('.hero');
  const blobs = document.querySelectorAll('.hero-gradient-blob');
  let width = 0;
  let height = 0;
  let mouseX = -1000;
  let mouseY = -1000;

  const particles = [];
  const particleCount = window.innerWidth < 768 ? 28 : 48;
  const maxDistance = 120;

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.45;
      this.vy = (Math.random() - 0.5) * 0.45;
      this.radius = Math.random() * 1.8 + 1.2;
      this.alpha = Math.random() * 0.45 + 0.35;
      this.hue = Math.random() > 0.5 ? 200 : 255;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < -20) this.x = width + 20;
      if (this.x > width + 20) this.x = -20;
      if (this.y < -20) this.y = height + 20;
      if (this.y > height + 20) this.y = -20;
    }
    draw(scrollShift) {
      const renderY = this.y - scrollShift * 0.35;
      ctx.beginPath();
      ctx.arc(this.x, renderY, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${this.hue}, 85%, 75%, ${this.alpha})`;
      ctx.fill();
    }
  }

  const initCanvas = () => {
    width = heroSection ? heroSection.clientWidth : window.innerWidth;
    height = heroSection ? heroSection.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroCanvas.width = width * dpr;
    heroCanvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    particles.length = 0;
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }
  };

  const drawMesh = () => {
    ctx.clearRect(0, 0, width, height);
    const scrollShift = window.scrollY;

    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw(scrollShift);

      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = (particles[i].y - scrollShift * 0.35) - (particles[j].y - scrollShift * 0.35);
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < maxDistance) {
          const lineAlpha = (1 - dist / maxDistance) * 0.28;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y - scrollShift * 0.35);
          ctx.lineTo(particles[j].x, particles[j].y - scrollShift * 0.35);
          ctx.strokeStyle = `rgba(157, 206, 239, ${lineAlpha})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      if (mouseX > 0 && mouseY > 0) {
        const mdx = particles[i].x - mouseX;
        const mdy = (particles[i].y - scrollShift * 0.35) - mouseY;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 140) {
          const mAlpha = (1 - mdist / 140) * 0.35;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y - scrollShift * 0.35);
          ctx.lineTo(mouseX, mouseY);
          ctx.strokeStyle = `rgba(227, 255, 129, ${mAlpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    if (blobs.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const scrollRatio = Math.min(window.scrollY / Math.max(height, 1), 1.5);
      blobs.forEach((blob, index) => {
        const factor = (index + 1) * 35;
        const rotate = scrollRatio * (index % 2 === 0 ? 45 : -45);
        const scale = 1 + scrollRatio * 0.18;
        const translateY = scrollRatio * factor;
        blob.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`;
      });
    }

    requestAnimationFrame(drawMesh);
  };

  initCanvas();
  drawMesh();

  window.addEventListener('resize', initCanvas, { passive: true });
  window.addEventListener('mousemove', (e) => {
    if (heroSection) {
      const rect = heroSection.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    }
  }, { passive: true });
}
