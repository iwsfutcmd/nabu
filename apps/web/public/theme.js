// The theme chosen on this device (src/Preferences.tsx, THEME_KEY), before the first paint: index.html
// loads this file in its head, blocking, as a file of its own rather than an inline script, which the
// deployment's Content-Security-Policy refuses (deploy/Caddyfile: script-src 'self').
try {
  const theme = localStorage.getItem("nabu.theme");
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
} catch {
  // Storage blocked (a private window): the app applies the theme as it starts.
}
