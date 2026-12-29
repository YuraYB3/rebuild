/**
 * Runs before the first paint. The built HTML is in English, so a Ukrainian reader would see it flash.
 * globals.css hides the page until <LangRoot> has switched it. Same rule as preferredLang().
 */
export const LANG_SCRIPT = `try{var l=localStorage.getItem("rebuild:lang");if(l!=="en"&&l!=="uk")l=navigator.languages.some(function(x){return x.toLowerCase().indexOf("uk")===0})?"uk":"en";document.documentElement.lang=l;if(l==="uk")document.documentElement.dataset.lang="pending"}catch(e){}`;
