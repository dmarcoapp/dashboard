import { useCallback, useMemo, useState } from 'react';

/**
 * The rows picked in a list for a bulk action. After the list loads, keepOnly
 * drops the picks it no longer shows.
 */
export function useRowSelection(visibleIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggle = useCallback((id: string, checked: boolean) => {
    setSelectedIds((previous) => {
      if (checked) return previous.includes(id) ? previous : [...previous, id];
      return previous.filter((selected) => selected !== id);
    });
  }, []);

  const selectedVisibleCount = useMemo(() => visibleIds.filter((id) => selectedIds.includes(id)).length, [visibleIds, selectedIds]);
  const allVisibleSelected = visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  const toggleAllVisible = useCallback(
    (checked: boolean) => {
      setSelectedIds((previous) => (checked ? Array.from(new Set([...previous, ...visibleIds])) : previous.filter((id) => !visibleIds.includes(id))));
    },
    [visibleIds],
  );

  const keepOnly = useCallback((ids: string[]) => setSelectedIds((previous) => previous.filter((id) => ids.includes(id))), []);
  const clear = useCallback(() => setSelectedIds([]), []);
  const remove = useCallback((id: string) => setSelectedIds((previous) => previous.filter((selected) => selected !== id)), []);

  return {
    selectedIds,
    isSelected: (id: string) => selectedIds.includes(id),
    toggle,
    toggleAllVisible,
    headerState: allVisibleSelected ? true : someVisibleSelected ? ('indeterminate' as const) : false,
    keepOnly,
    clear,
    remove,
  };
}
