import { useCallback } from 'react';
import { useApp } from '../context/AppContext';

/** Next/previous/repeat helpers over the remaining shopping items. */
export function useItemFocus() {
  const {
    remainingItems, focusedItemIndex, setFocusedItemIndex,
    focusItemByDelta, repeatCurrentItem, announce,
  } = useApp();
  const count = remainingItems.length;
  const normalisedIndex = count ? focusedItemIndex % count : 0;
  const selectedItem = count ? remainingItems[normalisedIndex] : null;

  const selectAt = useCallback(
    (index) => {
      if (!count) return;
      const nextIndex = ((index % count) + count) % count;
      setFocusedItemIndex(nextIndex);
      const item = remainingItems[nextIndex];
      announce(`Selected ${item.name}. ${item.quantity} ${item.quantity === '1' ? 'item' : 'items'}.`, { interrupt: true });
    },
    [count, remainingItems, setFocusedItemIndex, announce]
  );

  return {
    count,
    selectedItem,
    index: normalisedIndex,
    selectAt,
    next: () => focusItemByDelta(1),
    previous: () => focusItemByDelta(-1),
    repeat: repeatCurrentItem,
  };
}

export default useItemFocus;
