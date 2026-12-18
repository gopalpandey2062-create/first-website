// Safeguard: if opened on a phone with "Desktop site" / wide WebView (layout >= 800px on a <= 500px phone screen),
    // scale viewport to fit 100% of the mobile screen so half the page is never cut off.
    (function () {
      var sw = Math.min(window.screen && window.screen.width || 9999, window.screen && window.screen.height || 9999);
      if (sw <= 500 && window.innerWidth >= 800) {
        var vp = document.querySelector('meta[name="viewport"]');
        if (vp) {
          var scale = (sw / window.innerWidth).toFixed(4);
          vp.setAttribute('content', 'width=' + window.innerWidth + ', initial-scale=' + scale + ', maximum-scale=5.0, viewport-fit=cover');
        }
      }
    })();

    // Mobile menu toggle (Progressive Enhancement — page works without JS)
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    menuToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    // Close menu after clicking a link (mobile)
    navMenu.querySelectorAll('a').forEach(link =>
      link.addEventListener('click', () => navMenu.classList.remove('open'))
    );

    // Highlight active nav link on scroll
    const sections = document.querySelectorAll('main section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    window.addEventListener('scroll', () => {
      let current = 'home';
      sections.forEach(s => { if (window.scrollY >= s.offsetTop - 140) current = s.id; });
      navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
    }, { passive: true });

    // Copy email to clipboard
    document.getElementById('copyEmailBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('gopalpandey2062@gmail.com');
        alert('Email copied: gopalpandey2062@gmail.com');
      } catch { alert('Email: gopalpandey2062@gmail.com'); }
    });

    // Demo contact form (no backend in Practical 1 — shows success message)
    document.getElementById('contactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('formAlert');
      alertBox.textContent = '✓ Thank you! Your message has been noted. (Demo form — please email gopalpandey2062@gmail.com directly.)';
      alertBox.classList.add('show');
      e.target.reset();
    });

    // Auto year in footer
    document.getElementById('year').textContent = new Date().getFullYear();

/* ========================================================================
       PHOTO CHANGER — manual photo replacement + time-based auto-rotation
       - Safe in sandboxed previews (falls back cleanly if localStorage is blocked)
       - "Change Photo" replaces the active photo (persisted in localStorage)
       - "+ Add Photos" adds multiple photos that rotate automatically on timer
       - Adjustable interval (3s / 5s / 10s / 30s / Off) + live clock & greeting
       ======================================================================== */
    (function () {
      const mainPhoto = document.getElementById('mainPhoto');
      const navAvatar = document.getElementById('navAvatarImg');
      const dotsBox = document.getElementById('photoDots');
      const counter = document.getElementById('photoCounter');
      const clock = document.getElementById('photoClock');
      const greeting = document.getElementById('timeGreeting');
      const intervalSelect = document.getElementById('photoInterval');
      const prevBtn = document.getElementById('photoPrev');
      const nextBtn = document.getElementById('photoNext');
      const removeBtn = document.getElementById('removePhotoBtn');
      const resetBtn = document.getElementById('resetPhotoBtn');

      const LS_PHOTOS = 'gopalPhotosV2';
      const LS_INDEX = 'gopalPhotoIndexV2';
      const LS_INTERVAL = 'gopalPhotoIntervalV2';
      const DEFAULT_SRC = mainPhoto.getAttribute('src');

      // Safe storage helpers (prevents SecurityError in sandboxed iframes)
      function storageGet(key, fallback) {
        try {
          const val = window.localStorage.getItem(key);
          return val !== null ? val : fallback;
        } catch (e) {
          return fallback;
        }
      }

      function storageSet(key, val) {
        try {
          window.localStorage.setItem(key, val);
        } catch (e) {
          if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
            alert('Browser storage is full — photo will stay active for this session. Try removing older photos.');
          }
        }
      }

      function storageRemove(key) {
        try { window.localStorage.removeItem(key); } catch (e) {}
      }

      let photos = [];
      try {
        photos = JSON.parse(storageGet(LS_PHOTOS, '[]'));
      } catch (e) {
        photos = [];
      }
      if (!Array.isArray(photos) || photos.length === 0) {
        photos = [DEFAULT_SRC];
      }

      let index = parseInt(storageGet(LS_INDEX, '0'), 10);
      if (isNaN(index) || index < 0 || index >= photos.length) index = 0;

      let intervalMs = parseInt(storageGet(LS_INTERVAL, '5000'), 10);
      if (![0, 3000, 5000, 10000, 30000].includes(intervalMs)) intervalMs = 5000;
      intervalSelect.value = String(intervalMs);

      let timer = null;

      function save() {
        storageSet(LS_PHOTOS, JSON.stringify(photos));
        storageSet(LS_INDEX, String(index));
        storageSet(LS_INTERVAL, String(intervalMs));
      }

      function isModified() {
        return photos.length !== 1 || photos[0] !== DEFAULT_SRC;
      }

      function updateUI() {
        dotsBox.innerHTML = '';
        if (photos.length > 1) {
          photos.forEach((_, i) => {
            const d = document.createElement('button');
            d.type = 'button';
            d.className = 'photo-dot' + (i === index ? ' active' : '');
            d.setAttribute('aria-label', 'Show photo ' + (i + 1));
            d.addEventListener('click', () => { show(i); restartAuto(); });
            dotsBox.appendChild(d);
          });
        }

        const autoLabel = (photos.length > 1 && intervalMs > 0)
          ? ' • Auto every ' + (intervalMs / 1000) + 's'
          : (photos.length > 1 ? ' • Auto paused' : '');
        counter.textContent = 'Photo ' + (index + 1) + ' of ' + photos.length + autoLabel;

        prevBtn.hidden = photos.length <= 1;
        nextBtn.hidden = photos.length <= 1;
        removeBtn.hidden = photos.length <= 1;
        resetBtn.hidden = !isModified();
      }

      function show(i, animate) {
        index = (i + photos.length) % photos.length;
        if (animate !== false) {
          mainPhoto.classList.add('fading');
          setTimeout(() => {
            mainPhoto.src = photos[index];
            if (navAvatar) navAvatar.src = photos[index];
            mainPhoto.classList.remove('fading');
          }, 160);
        } else {
          mainPhoto.src = photos[index];
          if (navAvatar) navAvatar.src = photos[index];
        }
        updateUI();
        save();
      }

      function next() { show(index + 1, true); }
      function prev() { show(index - 1, true); }

      function restartAuto() {
        if (timer) clearInterval(timer);
        timer = null;
        if (intervalMs > 0 && photos.length > 1) {
          timer = setInterval(next, intervalMs);
        }
        updateUI();
      }

      nextBtn.addEventListener('click', () => { next(); restartAuto(); });
      prevBtn.addEventListener('click', () => { prev(); restartAuto(); });

      intervalSelect.addEventListener('change', () => {
        intervalMs = parseInt(intervalSelect.value, 10) || 0;
        save();
        restartAuto();
      });

      // Pause auto-rotation while hovering over the portrait
      const frame = document.querySelector('.photo-frame');
      frame.addEventListener('mouseenter', () => { if (timer) clearInterval(timer); });
      frame.addEventListener('mouseleave', restartAuto);

      // Resize uploaded image to max 900px so it stays fast and fits storage
      function fileToDataURL(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const max = 900;
              const scale = Math.min(1, max / Math.max(img.width, img.height));
              const canvas = document.createElement('canvas');
              canvas.width = Math.round(img.width * scale);
              canvas.height = Math.round(img.height * scale);
              canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = reject;
            img.src = reader.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }

      const inputReplace = document.getElementById('photoInputReplace');
      const inputAdd = document.getElementById('photoInputAdd');

      document.getElementById('changePhotoBtn').addEventListener('click', () => inputReplace.click());
      document.getElementById('addPhotoBtn').addEventListener('click', () => inputAdd.click());

      inputReplace.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          photos[index] = await fileToDataURL(file);
          show(index, true);
          restartAuto();
        } catch (err) {
          alert('Could not load that image. Please select a JPG, PNG, or WebP file.');
        }
        inputReplace.value = '';
      });

      inputAdd.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        try {
          for (const f of files) {
            photos.push(await fileToDataURL(f));
          }
          show(photos.length - 1, true);
          restartAuto();
        } catch (err) {
          alert('Could not load one of the selected images.');
        }
        inputAdd.value = '';
      });

      removeBtn.addEventListener('click', () => {
        if (photos.length <= 1) return;
        photos.splice(index, 1);
        if (index >= photos.length) index = photos.length - 1;
        show(index, true);
        restartAuto();
      });

      resetBtn.addEventListener('click', () => {
        photos = [DEFAULT_SRC];
        index = 0;
        storageRemove(LS_PHOTOS);
        storageRemove(LS_INDEX);
        show(0, true);
        restartAuto();
      });

      // Live clock + time-of-day greeting
      function tickClock() {
        const now = new Date();
        clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const h = now.getHours();
        greeting.textContent =
          h < 12 ? 'Good morning!' :
          h < 17 ? 'Good afternoon!' :
          h < 21 ? 'Good evening!' : 'Good night!';
      }
      tickClock();
      setInterval(tickClock, 1000);

      // Initialize without fade flash
      show(index, false);
      restartAuto();
    })();
