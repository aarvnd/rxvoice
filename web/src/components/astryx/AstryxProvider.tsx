import { useEffect, useState } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

// Wraps the app in the Astryx theme and keeps its light/dark mode in step
// with the `.dark` class that the RxVoice theme toggle sets on <html>.
export function AstryxProvider({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains('dark'));
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    sync();
    return () => observer.disconnect();
  }, []);

  return (
    <Theme theme={neutralTheme} mode={dark ? 'dark' : 'light'}>
      {children}
    </Theme>
  );
}
