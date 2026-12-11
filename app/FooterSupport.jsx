'use client';

import { useEffect, useRef } from 'react';

export default function FooterSupport() {
  const ref = useRef(null);

  useEffect(() => {
    const widget = ref.current;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/support-api/status', { signal: controller.signal });
        if (!response.ok || !(await response.json()).enabled) return;
        const { mountFooterSupport } = await import(/* webpackIgnore: true */ '/support-widget.js');
        if (!controller.signal.aborted) mountFooterSupport(widget);
      } catch {
        // The footer still works if support is unavailable.
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void load();
    }, { rootMargin: '250px' });
    observer.observe(widget.parentElement);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);

  return <megapolis-support ref={ref} hidden />;
}
