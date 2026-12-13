import { onBeforeUnmount, onMounted } from 'vue';

/** Keyboard use of an open menu: starts on the checked option, arrows move, Escape closes. */
export function useMenuKeys(el, close) {
  function focusCurrent() {
    const target = el.value.querySelector('[aria-checked="true"]') || el.value.querySelector('button');
    if (target) target.focus();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const options = Array.from(el.value.querySelectorAll('.opt'));
    const active = document.activeElement;
    const row = active.closest('.opt-row'); // an option with buttons of its own beside it
    const i = options.indexOf((row && row.querySelector('.opt')) || active);
    const next = e.key === 'ArrowDown' ? (i + 1) % options.length : (i - 1 + options.length) % options.length;
    if (options[next]) options[next].focus();
  }

  onMounted(() => {
    focusCurrent();
    document.addEventListener('keydown', onKeyDown);
  });
  onBeforeUnmount(() => document.removeEventListener('keydown', onKeyDown));

  return { focusCurrent };
}
