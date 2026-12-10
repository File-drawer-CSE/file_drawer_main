import { useEffect } from 'react';

const BASE = 'The File Drawer';

/** Sets the document title; null gives the home title. */
export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} · Null results repository`;
  }, [title]);
}
