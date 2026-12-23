// The two inline scripts in app/layout.tsx. They run before first paint. Constants, so the security policy of the staff
// pages (proxy.ts) can allow exactly these two by their hash, and no other inline script.

/** Adds `motion` to <html> when JS runs and reduced motion is off. CSS only hides [data-reveal] elements under it. */
export const motionScript = `(function(){try{if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("motion")}}catch(e){}})()`

/** The saved theme, without a flash. Same key and result as next-themes, whose own script is switched off (theme-provider.tsx). */
export const themeScript = `(function(){var t="dark";try{if(localStorage.getItem("theme")==="light")t="light"}catch(e){}var d=document.documentElement;d.classList.remove("light","dark");d.classList.add(t);d.style.colorScheme=t})()`
