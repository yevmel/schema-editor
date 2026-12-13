<script setup>
import { nextTick } from 'vue';

defineOptions({ inheritAttrs: false }); // attributes and listeners go to the input, not the wrapper

const props = defineProps({
  modelValue: { type: String, required: true },
  label: { type: String, required: true },
  problem: { type: String, default: null },
  hint: { type: String, default: undefined },
  variant: { type: String, default: '' }, // 'type-name' or 'value': styles the input and its sizer alike
  sizerFallback: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);

function onInput(e) {
  const input = e.target;
  emit('update:modelValue', input.value);
  // An edit can be turned down while the JSON is invalid; show the real value again.
  nextTick(() => { if (input.value !== props.modelValue) input.value = props.modelValue; });
}
</script>

<template>
  <!-- The hidden sizer holds the same text, so the input is as wide as its value. -->
  <span class="name-wrap"><span aria-hidden="true" class="sizer" :class="variant">{{ modelValue || sizerFallback }}</span><input
    class="name"
    :class="[variant, { bad: problem }]"
    :aria-label="label"
    :title="problem || hint"
    :aria-invalid="problem ? 'true' : undefined"
    :value="modelValue"
    spellcheck="false"
    size="1"
    v-bind="$attrs"
    @input="onInput"
  ></span>
</template>
