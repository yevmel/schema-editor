<script setup>
defineProps({
  on: Boolean,
  label: { type: String, required: true },
});
</script>

<template>
  <button class="switch" type="button" role="switch" :aria-checked="on" :aria-label="label">
    <span aria-hidden="true" class="track" :class="{ on }"><span class="knob"></span></span><slot />
  </button>
</template>
