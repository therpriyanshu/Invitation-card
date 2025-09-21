/* ---------- CONFIG - replace with your image paths ---------- */
const imageSources = ["image1.jpg", "image2.jpg", "image3.jpg"];
/* ----------------------------------------------------------- */

let slidesData = imageSources.map(() => ({ elements: [] }));
let activeSlide = 0,
  selectedElId = null;
let swiper = null;

const uid = () => "id_" + Math.floor(Math.random() * 1e9) + "_" + Date.now();

/* Build slides */
function buildSlides() {
  const wrapper = document.getElementById("swiper-wrapper");
  wrapper.innerHTML = "";
  imageSources.forEach((src, i) => {
    const slide = document.createElement("div");
    slide.className = "swiper-slide";
    slide.innerHTML = `
      <div class="frame">
        <div class="canvas" data-slide-index="${i}">
          <img draggable="false" src="${src}" alt="slide-${i}" />
        </div>
      </div>`;
    wrapper.appendChild(slide);
  });
}

/* Render text elements */
function renderSlideElements(index) {
  const canvas = document.querySelector(`.canvas[data-slide-index="${index}"]`);
  if (!canvas) return;
  Array.from(canvas.querySelectorAll(".text-item")).forEach((n) => n.remove());

  slidesData[index].elements.forEach((el) => {
    const d = document.createElement("div");
    d.className = "text-item";
    d.dataset.id = el.id;
    d.style.left = el.left;
    d.style.top = el.top;
    d.style.fontSize = el.fontSize + "px";
    d.style.fontFamily = el.fontFamily;
    d.style.color = el.color;
    d.style.lineHeight = el.lineHeight;
    d.style.textAlign = el.align;

    d.style.fontWeight = el.bold ? "700" : "400";
    d.style.fontStyle = el.italic ? "italic" : "normal";

    d.innerText = el.text;
    d.setAttribute("contenteditable", "false");

    if (selectedElId && selectedElId === el.id && index === activeSlide)
      d.classList.add("selected");

    canvas.appendChild(d);
    attachPointerHandlers(d, canvas, index);

    // editing
    d.addEventListener("dblclick", (ev) => {
      ev.stopPropagation();
      d.setAttribute("contenteditable", "true");
      d.focus();
    });

    d.addEventListener("blur", () => {
      d.setAttribute("contenteditable", "false");
      const model = slidesData[index].elements.find((x) => x.id === el.id);
      if (model) {
        model.text = d.innerText;
        if (selectedElId === el.id)
          document.getElementById("txt-content").value = model.text;
      }
    });

    d.addEventListener("input", () => {
      const model = slidesData[index].elements.find((x) => x.id === el.id);
      if (model) {
        model.text = d.innerText;
        if (selectedElId === el.id)
          document.getElementById("txt-content").value = model.text;
      }
    });

    d.addEventListener("click", (e) => {
      e.stopPropagation();
      selectElement(index, el.id);
    });
  });
}

/* Attach drag */
function attachPointerHandlers(item, canvas, slideIndex) {
  let dragging = false;
  let startX = 0,
    startY = 0,
    origLeft = 0,
    origTop = 0;

  function onPointerDown(ev) {
    if (item.getAttribute("contenteditable") === "true") return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;

    ev.stopPropagation();
    ev.preventDefault();

    try {
      item.setPointerCapture(ev.pointerId);
    } catch (_) {}
    dragging = true;
    startX = ev.clientX;
    startY = ev.clientY;

    const rect = item.getBoundingClientRect();
    const parentRect = canvas.getBoundingClientRect();
    origLeft = rect.left - parentRect.left;
    origTop = rect.top - parentRect.top;

    if (swiper) swiper.allowTouchMove = false;

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  }

  function onPointerMove(ev) {
    if (!dragging) return;
    ev.preventDefault();

    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;

    const parentRect = canvas.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    let newLeft = origLeft + dx;
    let newTop = origTop + dy;

    newLeft = Math.max(0, Math.min(newLeft, parentRect.width - itemRect.width));
    newTop = Math.max(0, Math.min(newTop, parentRect.height - itemRect.height));

    const leftPct = (newLeft / parentRect.width) * 100;
    const topPct = (newTop / parentRect.height) * 100;

    item.style.left = leftPct + "%";
    item.style.top = topPct + "%";
  }

  function onPointerUp(ev) {
    if (!dragging) return;
    dragging = false;
    try {
      item.releasePointerCapture(ev.pointerId);
    } catch (_) {}

    const elId = item.dataset.id;
    const modelEl = slidesData[slideIndex].elements.find((x) => x.id === elId);
    if (modelEl) {
      modelEl.left = item.style.left;
      modelEl.top = item.style.top;
    }

    if (swiper) swiper.allowTouchMove = true;

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
  }

  item.addEventListener("pointerdown", onPointerDown);
}

/* Select / deselect */
function selectElement(slideIndex, id) {
  document
    .querySelectorAll(".text-item.selected")
    .forEach((n) => n.classList.remove("selected"));
  selectedElId = id;
  activeSlide = slideIndex;
  const canvas = document.querySelector(
    `.canvas[data-slide-index="${slideIndex}"]`
  );
  const dom = canvas
    ? canvas.querySelector(`.text-item[data-id="${id}"]`)
    : null;
  if (dom) dom.classList.add("selected");
  updateEditorForSelected();
}
function deselect() {
  selectedElId = null;
  document.getElementById("slide-index").innerText = activeSlide + 1;
  document
    .querySelectorAll(".text-item.selected")
    .forEach((n) => n.classList.remove("selected"));
  document.getElementById("txt-content").value = "";
}

/* Add text */
function addTextToActive() {
  const id = uid();
  const el = {
    id,
    text: "New text",
    left: "10%",
    top: "10%",
    fontSize: 26,
    fontFamily: "Georgia",
    color: "#221a11",
    bold: false,
    italic: false,
    align: "left",
    lineHeight: 1.2,
    startAnim: "",
    endAnim: "",
  };
  slidesData[activeSlide].elements.push(el);
  renderSlideElements(activeSlide);
  selectElement(activeSlide, id);
  document.getElementById("txt-content").value = el.text;
}

/* Update editor values */
function updateEditorForSelected() {
  document.getElementById("slide-index").innerText = activeSlide + 1;
  if (!selectedElId) {
    document.getElementById("txt-content").value = "";
    return;
  }
  const el = slidesData[activeSlide].elements.find(
    (x) => x.id === selectedElId
  );
  if (!el) return;
  document.getElementById("txt-content").value = el.text;
  document.getElementById("txt-family").value = el.fontFamily;
  document.getElementById("txt-size").value = el.fontSize;
  document.getElementById("txt-color").value = el.color;
  document.getElementById("txt-lineheight").value = el.lineHeight;
  document.getElementById("start-animation").value = el.startAnim;
  document.getElementById("end-animation").value = el.endAnim;
}

/* Apply changes */
function applyEditorChanges() {
  if (!selectedElId) return;
  const el = slidesData[activeSlide].elements.find(
    (x) => x.id === selectedElId
  );
  if (!el) return;

  el.text = document.getElementById("txt-content").value;
  el.fontFamily = document.getElementById("txt-family").value;
  el.fontSize =
    parseInt(document.getElementById("txt-size").value, 10) || el.fontSize;
  el.color = document.getElementById("txt-color").value;
  el.lineHeight =
    parseFloat(document.getElementById("txt-lineheight").value) || 1.2;
  el.startAnim = document.getElementById("start-animation").value;
  el.endAnim = document.getElementById("end-animation").value;

  const canvas = document.querySelector(
    `.canvas[data-slide-index="${activeSlide}"]`
  );
  const dom = canvas
    ? canvas.querySelector(`.text-item[data-id="${selectedElId}"]`)
    : null;
  if (dom) {
    dom.innerText = el.text;
    dom.style.fontFamily = el.fontFamily;
    dom.style.fontSize = el.fontSize + "px";
    dom.style.color = el.color;
    dom.style.lineHeight = el.lineHeight;
    dom.style.textAlign = el.align;
    dom.style.fontWeight = el.bold ? "700" : "400";
    dom.style.fontStyle = el.italic ? "italic" : "normal";
  }
}

/* Delete */
function deleteSelected() {
  if (!selectedElId) return;
  slidesData[activeSlide].elements = slidesData[activeSlide].elements.filter(
    (x) => x.id !== selectedElId
  );
  selectedElId = null;
  renderSlideElements(activeSlide);
  updateEditorForSelected();
}

/* Alignment buttons */
function setAlign(value) {
  if (!selectedElId) return;
  const el = slidesData[activeSlide].elements.find(
    (x) => x.id === selectedElId
  );
  if (!el) return;
  el.align = value;
  applyEditorChanges();
}

/* Toggle bold/italic */
function toggleBold() {
  if (!selectedElId) return;
  const el = slidesData[activeSlide].elements.find(
    (x) => x.id === selectedElId
  );
  if (!el) return;
  el.bold = !el.bold;
  applyEditorChanges();
}
function toggleItalic() {
  if (!selectedElId) return;
  const el = slidesData[activeSlide].elements.find(
    (x) => x.id === selectedElId
  );
  if (!el) return;
  el.italic = !el.italic;
  applyEditorChanges();
}

/* Render all slides */
function renderAllSlides() {
  imageSources.forEach((_, i) => renderSlideElements(i));
  updateEditorForSelected();
}

/* Init */
function init() {
  buildSlides();

  swiper = new Swiper(".swiper", {
    slidesPerView: 1,
    spaceBetween: 30,
    centeredSlides: true,
    pagination: { el: ".swiper-pagination", clickable: true },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    on: {
      slideChange: function () {
        activeSlide = swiper.realIndex;
        selectedElId = null;
        renderAllSlides();
      },
    },
  });

  renderAllSlides();

  // controls
  document
    .getElementById("add-text")
    .addEventListener("click", addTextToActive);
  document.getElementById("deselect").addEventListener("click", deselect);
  document
    .getElementById("txt-content")
    .addEventListener("input", applyEditorChanges);
  document
    .getElementById("txt-family")
    .addEventListener("change", applyEditorChanges);
  document
    .getElementById("txt-size")
    .addEventListener("input", applyEditorChanges);
  document
    .getElementById("txt-color")
    .addEventListener("input", applyEditorChanges);
  document
    .getElementById("txt-lineheight")
    .addEventListener("input", applyEditorChanges);
  document
    .getElementById("start-animation")
    .addEventListener("change", applyEditorChanges);
  document
    .getElementById("end-animation")
    .addEventListener("change", applyEditorChanges);

  document
    .getElementById("align-left")
    .addEventListener("click", () => setAlign("left"));
  document
    .getElementById("align-center")
    .addEventListener("click", () => setAlign("center"));
  document
    .getElementById("align-right")
    .addEventListener("click", () => setAlign("right"));

  document.getElementById("btn-bold").addEventListener("click", toggleBold);
  document.getElementById("btn-italic").addEventListener("click", toggleItalic);

  document
    .getElementById("btn-delete")
    .addEventListener("click", deleteSelected);

  document
    .querySelectorAll(".canvas")
    .forEach((c) => c.addEventListener("click", deselect));

  window.addEventListener("resize", renderAllSlides);
}

init();
