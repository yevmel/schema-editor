<script>
const path = (d) => ['path', { d }];
const rect = (x, y, width, height, rx) => ['rect', { x, y, width, height, rx }];

const ICONS = {
  alert: [['circle', { cx: 8, cy: 8, r: 6 }], path('M8 5v3.5M8 11h.01')],
  document: [
    path('M9.5 1.75H4.25a1.5 1.5 0 0 0-1.5 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5h7.5a1.5 1.5 0 0 0 1.5-1.5V5.5z'),
    path('M9.5 1.75V5.5h3.75'),
  ],
  chevron: [path('M6 3.5l4.5 4.5L6 12.5')],
  caret: [path('M4 6l4 4 4-4')],
  grip: [path('M4.5 4.5h.01M4.5 8h.01M4.5 11.5h.01M7.5 4.5h.01M7.5 8h.01M7.5 11.5h.01')],
  plus: [path('M8 3v10M3 8h10')],
  trash: [path('M2.5 4.5h11M6.5 4.5V2.75h3V4.5M4 4.5l.7 8.75h6.6L12 4.5')],
  close: [path('M4 4l8 8M12 4l-8 8')],
  check: [path('M3.5 8.5l3 3 6-7')],
  lock: [rect(3, 7, 10, 7, 1.5), path('M5.5 7V5a2.5 2.5 0 0 1 5 0v2')],
  braces: [path('M5.5 2.5c-1.5 0-2 .8-2 2v1.75c0 .9-.6 1.5-1.5 1.75.9.25 1.5.85 1.5 1.75v1.75c0 1.2.5 2 2 2M10.5 2.5c1.5 0 2 .8 2 2v1.75c0 .9.6 1.5 1.5 1.75-.9.25-1.5.85-1.5 1.75v1.75c0 1.2-.5 2-2 2')],
  typescript: [
    rect(2.5, 2.5, 11, 11, 2),
    path('M5 7h3.5M6.75 7v4.5M12 7.25c-.3-.5-.8-.75-1.4-.75-.8 0-1.35.45-1.35 1.05 0 1.4 2.85.9 2.85 2.45 0 .65-.6 1.15-1.45 1.15-.7 0-1.25-.3-1.55-.85'),
  ],
  copy: [rect(9, 9, 11, 11, 2), path('M5 15V6a2 2 0 0 1 2-2h9')],
  sun: [
    ['circle', { cx: 8, cy: 8, r: 2.75 }],
    path('M8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M12.6 3.4l-.9.9M4.3 11.7l-.9.9'),
  ],
  crescent: [path('M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1z')],
  copied: [path('M5 12l5 5 9-10')],
};

const VIEW_BOXES = { grip: '0 0 12 16', copy: '0 0 24 24', copied: '0 0 24 24' };
</script>

<script setup>
defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 14 },
  height: { type: Number, default: undefined }, // for icons that aren't square
});
</script>

<template>
  <svg aria-hidden="true" class="ic" :width="size" :height="height || size" :viewBox="VIEW_BOXES[name] || '0 0 16 16'">
    <component :is="tag" v-for="([tag, attrs], i) in ICONS[name]" :key="i" v-bind="attrs" />
  </svg>
</template>
