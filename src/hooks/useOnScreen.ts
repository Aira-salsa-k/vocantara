import { useEffect, useState, type RefObject } from "react";

/** True while at least 30% of the element is visible; used to play demos only when seen. */
export const useOnScreen = (ref: RefObject<HTMLElement | null>) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);

  return visible;
};
