// Appliqué avant le premier rendu (script classique, synchrone) : évite un éclair du mauvais thème.
(function () {
  try {
    var brut = localStorage.getItem('vision2027.v1');
    var theme = brut ? (JSON.parse(brut).prefs || {}).theme : null;
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
      var m = document.querySelector('meta[name="color-scheme"]');
      if (m) m.setAttribute('content', theme);
    }
  } catch (e) { /* stockage indisponible : on suit le système */ }
})();
