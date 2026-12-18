(function(){
  if (!/\.cn$/.test(location.hostname)) return;
  var ICP = '<a class="pccs-icp-link" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">苏ICP备2024126542号-1</a>';
  function inject(){
    var host = document.querySelector('.foot-bottom, .foot-sub-bottom');
    if (host){
      var span = document.createElement('span');
      span.className = 'pccs-icp-footer';
      span.innerHTML = ICP;
      host.appendChild(span);
      return true;
    }
    return false;
  }
  if (!inject()){
    // Host container not ready yet (pccs-home.js injects the main-page footer at runtime).
    // Retry after DOMContentLoaded + a frame, then give up with body-append fallback.
    document.addEventListener('DOMContentLoaded', function(){
      if (inject()) return;
      requestAnimationFrame(function(){
        if (inject()) return;
        // Fallback: append to body with inline styling so it still shows legally, even if layout is awkward.
        var fallback = document.createElement('div');
        fallback.className = 'pccs-icp-footer pccs-icp-footer--fallback';
        fallback.innerHTML = ICP;
        document.body.appendChild(fallback);
      });
    });
  }
})();
