(function(){
  if (!/\.cn$/.test(location.hostname)) return;
  var div = document.createElement('div');
  div.className = 'pccs-icp-footer';
  div.innerHTML = '<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">苏ICP备2024126542号-1</a>';
  document.body.appendChild(div);
})();
