// MindPause PWA — no envía conversaciones ni notas; solo instala recursos públicos.
if ('serviceWorker' in navigator && window.isSecureContext) {
    // currentScript.src is root-relative to this project, even in nested game pages.
    const root = new URL('./', document.currentScript.src);
    navigator.serviceWorker.register(new URL('sw.js', root), {scope: root.pathname})
        .then(registration => registration.update().catch(() => {}))
        .catch(error => console.warn('MindPause offline:', error));
}
// A new version waits until the previous app windows are closed.
// No automatic reload: it would interrupt conversations or progress.
