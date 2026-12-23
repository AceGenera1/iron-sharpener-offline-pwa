/* Let restore detect other open Teaching/Journal tabs for this origin. */
(() => {
  'use strict';
  const key = 'iron-restore-v212.pending';
  if (!navigator.locks) return;
  let done;
  function acquire() {
    try {
      if (localStorage.getItem(key)) {
        window.location.replace('./restore-backup-v212.html');
        return;
      }
    } catch { return; }
    if (done) return;
    const untilPageHide = new Promise(resolve => { done = resolve; });
    navigator.locks.request('iron-restore-v212.app', {mode:'shared', ifAvailable:true}, async lock => {
      if (!lock) {
        window.location.replace('./restore-backup-v212.html');
        return;
      }
      await untilPageHide;
    }).catch(() => {});
  }
  acquire();
  window.addEventListener('pagehide', () => { if (done) done(); done = undefined; });
  window.addEventListener('pageshow', e => { if (e.persisted) acquire(); });
})();
