import { continueRender, delayRender } from "remotion";

export const DISPLAY_FONT = '"Fraunces", Georgia, serif';
export const SANS_FONT = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
export const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

let loaded = false;

export function ensureGoogleFonts() {
  if (loaded || typeof document === "undefined") return;
  loaded = true;
  const handle = delayRender("Loading Fraunces and Plus Jakarta Sans fonts");

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600..800;1,9..144,500..700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap";
  document.head.appendChild(link);

  const timeout = setTimeout(() => continueRender(handle), 4500);
  link.onload = () => {
    document.fonts.ready.then(() => {
      clearTimeout(timeout);
      continueRender(handle);
    });
  };
  link.onerror = () => {
    clearTimeout(timeout);
    continueRender(handle);
  };
}
