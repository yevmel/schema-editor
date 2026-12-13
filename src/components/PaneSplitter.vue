<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { persistCodeWidth } from '../lib/storage.js';

const MIN_CODE_WIDTH = 280;
const MIN_TREE_WIDTH = 560;

/** Width in px of the pane after the splitter, or null for the default split. */
const width = defineModel({ type: Number, default: null });

const el = ref(null);
const drag = ref(null);
const workspaceWidth = ref(0);

const workspace = () => el.value.parentElement;
const paneWidth = () => el.value.nextElementSibling.getBoundingClientRect().width;

// The tree pane's share of the width.
const share = computed(() => (width.value && workspaceWidth.value
  ? Math.round(100 * (1 - width.value / workspaceWidth.value))
  : 54));

function resizeTo(w) {
  const max = workspace().clientWidth - MIN_TREE_WIDTH - 1;
  const next = Math.round(Math.max(MIN_CODE_WIDTH, Math.min(max, w)));
  width.value = next;
  return next; // the model only reads back the new width once the parent has rendered
}

function onPointerDown(e) {
  if (e.button !== 0) return;
  e.preventDefault();
  drag.value = { startX: e.clientX, startW: paneWidth() };
  try { el.value.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  document.body.classList.add('resizing');
}

function onPointerMove(e) {
  if (drag.value) resizeTo(drag.value.startW - (e.clientX - drag.value.startX));
}

function onPointerUp() {
  if (!drag.value) return;
  drag.value = null;
  document.body.classList.remove('resizing');
  persistCodeWidth(width.value);
}

/** Left/Right move the splitter; Shift moves it further; Home/End give the code all or least room. */
function onKeyDown(e) {
  const step = e.shiftKey ? 96 : 24;
  let next;
  if (e.key === 'ArrowLeft') next = paneWidth() + step;
  else if (e.key === 'ArrowRight') next = paneWidth() - step;
  else if (e.key === 'Home') next = Infinity;
  else if (e.key === 'End') next = 0;
  else return;
  e.preventDefault();
  persistCodeWidth(resizeTo(next));
}

function reset() {
  width.value = null;
  persistCodeWidth(null);
}

let observer;
onMounted(() => {
  const measure = () => { workspaceWidth.value = workspace().clientWidth; };
  measure();
  observer = new ResizeObserver(measure);
  observer.observe(workspace());
});
onBeforeUnmount(() => {
  observer.disconnect();
  document.body.classList.remove('resizing');
});
</script>

<template>
  <div
    ref="el"
    class="splitter"
    :class="{ active: drag }"
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize the code editor"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="share"
    tabindex="0"
    title="Drag to resize. Double-click to reset."
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeyDown"
    @dblclick="reset"
  ></div>
</template>
