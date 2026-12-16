

(function () {
  'use strict';

  let _aboutCache = null;
  let _fetchPromise = null;

  function deepGet(obj, path) {
    return path.split('.').reduce(function(acc, key) {
      return acc != null ? acc[key] : undefined;
    }, obj);
  }

  function fetchAbout() {
    if (_aboutCache) return Promise.resolve(_aboutCache);
    if (_fetchPromise) return _fetchPromise;

    _fetchPromise = fetch('/api/about')
      .then(function(res) {
        if (!res.ok) throw new Error('Failed to load about_app.json');
        return res.json();
      })
      .then(function(data) {
        _aboutCache = data;
        _fetchPromise = null;
        return data;
      })
      .catch(function(err) {
        console.warn('[about_app.js] Could not load app metadata:', err);
        _fetchPromise = null;
        return null;
      });

    return _fetchPromise;
  }

  function populateAboutElements(data, root) {
    if (!data) return;
    var scope = root || document;

    scope.querySelectorAll('[data-about]').forEach(function(el) {
      var key = el.getAttribute('data-about');
      var value = deepGet(data, key);

      if (value == null) return;

      var isHtmlKey = el.hasAttribute('data-about-html');
      if (isHtmlKey) {
        el.innerHTML = String(value);
      } else {
        var format = el.getAttribute('data-about-format');
        var display = String(value);

        if (format === 'copyright') {
          display = '\u00A9 ' + value;
        } else if (format === 'version') {
          display = display.startsWith('v') ? display : 'v' + display;
        }

        el.textContent = display;
      }

      if (el.style.visibility === 'hidden') {
        el.style.visibility = '';
      }
    });
  }

  window.NeuraAbout = {
    
    get: fetchAbout,

    getValue: function(key) {
      return fetchAbout().then(function(data) {
        return data ? deepGet(data, key) : null;
      });
    },

    
    populate: function(root) {
      return fetchAbout().then(function(data) {
        populateAboutElements(data, root);
      });
    },

    getCached: function() {
      return _aboutCache;
    }
  };

  function init() {
    fetchAbout().then(function(data) {
      if (data) populateAboutElements(data, document);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
