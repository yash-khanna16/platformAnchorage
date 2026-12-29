// Pages are made in advance and are the same for everybody. This runs in <head> before anything is
// drawn and writes on <html> what is open for this person. globals.css hides the rest, so that
// the menu is right from the first moment. AccessWatcher keeps it up to date.
//
// The last part is the same as in startTheme.ts: React clears <html> when it starts a page over.
export const startAccess = `(function () {
  var page = document.documentElement, open = document.cookie.match(/(?:^|; )staff-access=([^;]*)/);
  page.setAttribute("data-access", open ? open[1].split(".").join(" ") : "");
  new MutationObserver(function (changes) {
    if (!page.hasAttribute("data-access")) page.setAttribute("data-access", changes[changes.length - 1].oldValue);
  }).observe(page, { attributeFilter: ["data-access"], attributeOldValue: true });
})();`;
