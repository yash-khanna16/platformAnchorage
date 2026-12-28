export const KEY = "anchorage-theme";

// Runs in <head> before anything is drawn, so a dark screen never flashes white first.
export const applySavedTheme = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}`;
