import { useEffect, useRef } from "react";

/** Move keyboard and screen-reader attention when a task moves to a new step. */
export function usePhaseFocus(phase: string) {
  const previous = useRef(phase);
  useEffect(() => {
    if (previous.current === phase) return;
    previous.current = phase;
    const heading = document.querySelector<HTMLElement>("#main-content h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }, [phase]);
}
