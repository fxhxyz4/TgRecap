export const prefsScript = `try{var d=document.documentElement;
if(localStorage.getItem("theme")==="light")d.dataset.theme="light";
if(localStorage.getItem("locale")==="en"){d.lang="en";d.dataset.pending=""}}catch(e){}`
