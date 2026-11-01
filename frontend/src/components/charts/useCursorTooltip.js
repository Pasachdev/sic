import { useCallback, useState } from 'react';

const CURSOR_GAP = 14;

/** Keep Recharts tooltips beside the current pointer instead of on a fixed point. */
export const useCursorTooltip = () => {
  const [position, setPosition] = useState(undefined);

  const handleChartMouseMove = useCallback((state, event) => {
    const bounds = event?.currentTarget?.getBoundingClientRect?.();
    if (bounds && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      setPosition({
        x: event.clientX - bounds.left + CURSOR_GAP,
        y: event.clientY - bounds.top + CURSOR_GAP,
      });
    } else if (Number.isFinite(state?.chartX) && Number.isFinite(state?.chartY)) {
      setPosition({
        x: state.chartX + CURSOR_GAP,
        y: state.chartY + CURSOR_GAP,
      });
    } else {
      setPosition(undefined);
    }
  }, []);

  const handleChartMouseLeave = useCallback(() => setPosition(undefined), []);

  return {
    tooltipPosition: position,
    handleChartMouseMove,
    handleChartMouseLeave,
  };
};
