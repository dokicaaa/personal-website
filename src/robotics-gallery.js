export function initRoboticsGallery() {
  const links = [...document.querySelectorAll(".robotics-photo-link")];
  const dialog = document.querySelector(".robotics-lightbox");
  if (!links.length || !dialog) return;

  const stage = dialog.querySelector(".robotics-lightbox-stage");
  const images = [...stage.querySelectorAll("img")];
  const count = dialog.querySelector("[data-gallery-count]");
  const total = String(links.length).padStart(2, "0");
  const preloaded = new Set();
  let current = 0;
  let visible = 0;
  let request = 0;
  let opener;
  let touchStart;

  // Use src (the full WebP), rather than currentSrc (the responsive thumbnail).
  const photo = (index) => links[index].querySelector("img");
  const wrap = (index) => (index + links.length) % links.length;

  function preload(index) {
    const { src } = photo(index);
    if (preloaded.has(src)) return;
    preloaded.add(src);
    new Image().src = src;
  }

  function setVisible(index, src, alt) {
    images.forEach((image, i) => {
      const isCurrent = i === index;
      if (isCurrent) {
        image.src = src;
        image.alt = alt;
      } else {
        image.alt = "";
      }
      image.classList.toggle("is-current", isCurrent);
      image.toggleAttribute("aria-hidden", !isCurrent);
    });
    visible = index;
  }

  async function show(index, { instant = false } = {}) {
    current = wrap(index);
    const { src, alt } = photo(current);
    count.textContent = `${String(current + 1).padStart(2, "0")} / ${total}`;
    preload(wrap(current + 1));
    preload(wrap(current - 1));

    const token = ++request;
    if (instant) {
      setVisible(visible, src, alt);
      return;
    }
    // Decode the next photo in the hidden layer, then crossfade to it.
    const next = 1 - visible;
    images[next].src = src;
    try {
      await images[next].decode();
    } catch {
      // Show it anyway; the browser will paint it when it arrives.
    }
    if (token !== request || !dialog.open) return;
    setVisible(next, src, alt);
  }

  links.forEach((link, index) => {
    link.addEventListener("click", () => {
      opener = link;
      show(index, { instant: true });
      dialog.showModal();
      document.body.classList.add("gallery-open");
    });
  });
  dialog
    .querySelector(".robotics-lightbox-close")
    .addEventListener("click", () => dialog.close());
  dialog
    .querySelector("[data-gallery-previous]")
    .addEventListener("click", () => show(current - 1));
  dialog
    .querySelector("[data-gallery-next]")
    .addEventListener("click", () => show(current + 1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(current + (event.key === "ArrowRight" ? 1 : -1));
  });
  // The photo is sized to its own aspect ratio, so the empty space around it
  // belongs to the stage or the dialog. Clicking there closes the viewer.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target === stage) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("gallery-open");
    opener?.focus({ preventScroll: true });
    touchStart = null;
  });
  stage.addEventListener(
    "touchstart",
    (event) => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener(
    "touchend",
    (event) => {
      if (!touchStart) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - touchStart.clientX;
      const dy = end.clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy))
        show(current + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
  stage.addEventListener("touchcancel", () => {
    touchStart = null;
  });
}
