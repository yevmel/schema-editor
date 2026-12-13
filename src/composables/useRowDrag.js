import { onBeforeUnmount, onMounted, shallowRef, triggerRef } from 'vue';

const ROW_HEIGHT = 36; // a row plus the gap below it, as style.css sets them

/** Drag to reorder: a field moves among its siblings, and the rows it passes slide out of the way. */
export function useRowDrag({ canStart, onDrop }) {
  const drag = shallowRef(null);

  function start(cardKey, rows, pos, e) {
    if (e.button !== 0 || !canStart()) return;
    const row = rows[pos];
    if (!row || row.locked) return;
    const rowEl = e.currentTarget.closest('.row');
    if (!rowEl) return;
    e.preventDefault();
    const blockOf = (p) => {
      const d = rows[p].depth;
      const keys = [rows[p].key];
      for (let i = p + 1; i < rows.length && rows[i].depth > d; i++) keys.push(rows[i].key);
      return keys;
    };
    const siblings = [];
    rows.forEach((r, p) => {
      if (p !== pos && r.kind === 'field' && !r.locked && r.parentId === row.parentId && r.depth === row.depth) {
        const keys = blockOf(p);
        siblings.push({ keys, h: keys.length * ROW_HEIGHT });
      }
    });
    const blockKeys = blockOf(pos);
    const heights = siblings.map((b) => b.h);
    const from = row.index;
    const prefix = heights.slice(0, from).reduce((a, b) => a + b, 0);
    drag.value = {
      cardKey,
      id: row.node.id,
      parentId: row.parentId,
      index: from,
      toIndex: from,
      blockKeys: new Set(blockKeys),
      dh: blockKeys.length * ROW_HEIGHT,
      siblings,
      heights,
      groupTop: rowEl.getBoundingClientRect().top - prefix,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }

  function move(e) {
    const d = drag.value;
    if (!d) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return;
      d.moved = true;
      document.body.classList.add('dragging');
    }
    const y = e.clientY;
    let toIndex = d.siblings.length;
    let top = d.groupTop;
    for (let i = 0; i < d.siblings.length; i++) {
      const blockTop = top + (i >= d.toIndex ? d.dh : 0);
      const bottom = blockTop + d.heights[i];
      if (y <= bottom) {
        toIndex = y <= blockTop + d.heights[i] / 2 ? i : i + 1;
        break;
      }
      top += d.heights[i];
    }
    if (toIndex === d.toIndex && d.applied) return;
    d.toIndex = toIndex;
    d.applied = true;
    triggerRef(drag);
  }

  function end() {
    drag.value = null;
    document.body.classList.remove('dragging');
  }

  function drop() {
    const d = drag.value;
    if (!d) return;
    end();
    if (d.moved && d.toIndex !== d.index) onDrop(d.id, d.parentId, d.toIndex);
  }

  const cancel = () => { if (drag.value) end(); };

  function onKeyDown(e) {
    if (drag.value && e.key === 'Escape') { e.preventDefault(); end(); }
  }

  /** How far each row of a card is shifted while one of its rows is dragged: row key → px, or null. */
  function shiftsFor(cardKey) {
    const d = drag.value;
    if (!d || !d.moved || d.cardKey !== cardKey) return null;
    const heightOf = (k) => d.heights.slice(0, k).reduce((a, b) => a + b, 0);
    const shifts = new Map();
    const own = heightOf(d.toIndex) - heightOf(d.index);
    d.blockKeys.forEach((k) => shifts.set(k, own));
    d.siblings.forEach((b, i) => {
      const dy = (i >= d.toIndex ? d.dh : 0) - (i >= d.index ? d.dh : 0);
      b.keys.forEach((k) => shifts.set(k, dy));
    });
    return shifts;
  }

  const isDragged = (rowKey) => !!drag.value && drag.value.moved && drag.value.blockKeys.has(rowKey);

  onMounted(() => {
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', drop);
    document.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', onKeyDown);
  });
  onBeforeUnmount(() => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', drop);
    document.removeEventListener('pointercancel', cancel);
    document.removeEventListener('keydown', onKeyDown);
    document.body.classList.remove('dragging');
  });

  return { start, shiftsFor, isDragged };
}
