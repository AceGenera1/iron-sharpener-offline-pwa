/* Read the same preference as Teaching, without touching backup or restore data. */
(function(){
  "use strict";
  try{
    const theme=localStorage.getItem("ironSharpenerUnified.theme");
    if(theme==="dark"||theme==="cream"||theme==="light")
      document.documentElement.dataset.ironTheme=theme==="dark"?"dark":"light";
  }catch(_){}
})();
