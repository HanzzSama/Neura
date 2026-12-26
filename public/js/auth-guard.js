

(function () {
  'use strict';

  var redirected = false;

  function releaseShield() {
    if (document.body) {
      document.body.classList.add('auth-cleared');
    }
    var shield = document.getElementById('auth-shield-style');
    if (shield) shield.remove();
    try {
      window.dispatchEvent(new CustomEvent('neura:auth-cleared'));
    } catch (e) {}
  }

  function isAdminSessionActive() {
    try {
      var isAdminAuth = localStorage.getItem('neura_admin_authenticated') === 'true' ||
                        sessionStorage.getItem('neura_admin_session') === 'true';
      var savedRole = localStorage.getItem('neura_user_role') || '';
      if (isAdminAuth && savedRole.toLowerCase() === 'admin') {
        return true;
      }
      var rawUser = localStorage.getItem('neura_auth_user');
      if (isAdminAuth && rawUser) {
        var user = JSON.parse(rawUser);
        var email = (user && user.email ? user.email.toLowerCase().trim() : '');
        var role = (user && user.role ? user.role : savedRole);
        if (role === 'Admin' || (role && role.toLowerCase() === 'admin') || email.endsWith('@neura.dr.id') || email === 'muhammadhasan.cg@gmail.com') {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function isSpecialAuthenticated() {
    
    if (isAdminSessionActive()) return true;

    try {
      var rawDemo = localStorage.getItem('neura_auth_user');
      if (rawDemo) {
        var demoUser = JSON.parse(rawDemo);
        if (demoUser && demoUser.uid && String(demoUser.uid).indexOf('demo_') === 0) {
          return true;
        }
      }
    } catch (e) {}

    try {
      var nakesRole = localStorage.getItem('neura_user_role');
      var nakesSession = localStorage.getItem('neura_nakes_session');
      if (nakesRole === 'Nakes' && nakesSession) {
        var ns = JSON.parse(nakesSession);
        if (ns && ns.email && ns.email.endsWith('@neura.ns.id')) {
          return true;
        }
      }
    } catch (e) {}

    return false;
  }

  function verifyAdminSessionWithServer() {
    try {
      var token = localStorage.getItem('neura_admin_token') || sessionStorage.getItem('neura_admin_token') || '';
      var isAdminRole = localStorage.getItem('neura_user_role') === 'Admin' || localStorage.getItem('neura_admin_authenticated') === 'true';
      if (!token && !isAdminRole) return;

      fetch('/api/admin/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token: token })
      })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data || !data.valid) {
          
          localStorage.removeItem('neura_admin_authenticated');
          localStorage.removeItem('neura_admin_token');
          sessionStorage.removeItem('neura_admin_session');
          sessionStorage.removeItem('neura_admin_token');
          redirectToWelcome('session_expired');
        } else {
          localStorage.setItem('neura_admin_authenticated', 'true');
          localStorage.setItem('neura_user_role', 'Admin');
        }
      })
      .catch(function () {});
    } catch (e) {}
  }

  function redirectToWelcome(reason, email) {
    if (redirected) return;
    if (isSpecialAuthenticated()) {
      releaseShield();
      return;
    }
    redirected = true;

    try {
      localStorage.removeItem('neura_auth_user');
      localStorage.removeItem('neura_user_profile');
      localStorage.removeItem('neura_nakes_session');
      localStorage.removeItem('neura_user_role');
      sessionStorage.setItem('neura_iris_active', 'true');
      sessionStorage.setItem('neura_iris_x', String(window.innerWidth / 2));
      sessionStorage.setItem('neura_iris_y', String(window.innerHeight / 2));
    } catch (e) {}

    var targetUrl = '/welcome?auth_required=true';
    if (reason === 'unverified') {
      targetUrl = '/welcome?unverified=true' + (email ? '&email=' + encodeURIComponent(email) : '');
    }

    window.location.replace(targetUrl);
  }

  function isNakesSessionActive() {
    try {
      var nakesRole = localStorage.getItem('neura_user_role');
      var nakesSession = localStorage.getItem('neura_nakes_session');
      if (nakesRole === 'Nakes' && nakesSession) {
        var ns = JSON.parse(nakesSession);
        if (ns && ns.email && ns.email.endsWith('@neura.ns.id')) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function runGuard(fb) {
    var path = (window.location && window.location.pathname) ? window.location.pathname.replace(/\/+$/, '') : '';
    var isAdminPage = (path === '/admin' || path === '/app/admin' || path === '/admin.html');
    var isNakesPage = (path === '/nakes' || path === '/nakes.html');

    
    
    if (path === '/app' && isAdminSessionActive()) {
      window.location.replace('/admin');
      return;
    }
    if (path === '/app' && isNakesSessionActive() && !isAdminSessionActive()) {
      window.location.replace('/nakes');
      return;
    }

    if (isAdminPage && !isAdminSessionActive()) {
      redirectToWelcome('not_logged_in');
      return;
    }

    if (isNakesPage && !isNakesSessionActive() && !isAdminSessionActive()) {
      redirectToWelcome('not_logged_in');
      return;
    }

    if (isSpecialAuthenticated()) {
      releaseShield();
      verifyAdminSessionWithServer();
      return;
    }

    if (!fb || !fb.auth || !fb.isConfigured) {
      if (isSpecialAuthenticated()) {
        releaseShield();
        return;
      }
      redirectToWelcome('not_logged_in');
      return;
    }

    var timeoutHandle = setTimeout(function () {
      if (!redirected) {
        if (isSpecialAuthenticated()) {
          releaseShield();
        } else {
          redirectToWelcome('not_logged_in');
        }
      }
    }, 8000);

    fb.auth.onAuthStateChanged(function (user) {
      clearTimeout(timeoutHandle);

      if (isSpecialAuthenticated()) {
        releaseShield();
        verifyAdminSessionWithServer();
        return;
      }

      if (!user) {
        redirectToWelcome('not_logged_in');
        return;
      }

      var isPasswordUser = user.providerData && user.providerData.some(function (p) {
        return p.providerId === 'password';
      });

      function publishAuthState(u, verified) {
        window.NeuraAuthState = {
          isEmailVerified: Boolean(verified),
          email: u.email || '',
          displayName: u.displayName || (u.email ? u.email.split('@')[0] : 'Pengguna'),
          provider: isPasswordUser ? 'password' : 'oauth',
          uid: u.uid || ''
        };
        document.documentElement.classList.toggle('neura-email-unverified', !verified);
        document.documentElement.classList.toggle('neura-email-verified', Boolean(verified));
        try {
          window.dispatchEvent(new CustomEvent('neura:auth-state', { detail: window.NeuraAuthState }));
        } catch (_) {}
      }

      if (!isPasswordUser) {
        updateLocalCache(user, true);
        publishAuthState(user, true);
        releaseShield();
        return;
      }

      // Soft-gated: tetap izinkan masuk Dashboard (/app) sambil memeriksa status verifikasi
      user.reload().then(function () {
        var freshUser = fb.auth.currentUser || user;
        if (freshUser && freshUser.emailVerified) {
          updateLocalCache(freshUser, true);
          publishAuthState(freshUser, true);
          releaseShield();
          return;
        }
        return fetch('/api/auth/check-verified?email=' + encodeURIComponent(user.email || ''))
          .then(function (r) { return r.json(); })
          .then(function (v) {
            var isOk = Boolean(v && v.verified);
            updateLocalCache(freshUser, isOk);
            publishAuthState(freshUser, isOk);
            releaseShield();
          })
          .catch(function () {
            updateLocalCache(freshUser, false);
            publishAuthState(freshUser, false);
            releaseShield();
          });
      }).catch(function () {
        fetch('/api/auth/check-verified?email=' + encodeURIComponent(user.email || ''))
          .then(function (r) { return r.json(); })
          .then(function (v) {
            var isOk = Boolean(v && v.verified);
            updateLocalCache(user, isOk);
            publishAuthState(user, isOk);
            releaseShield();
          })
          .catch(function () {
            updateLocalCache(user, false);
            publishAuthState(user, false);
            releaseShield();
          });
      });
    });
  }

  function updateLocalCache(user, forcedVerified) {
    try {
      var existingRaw = localStorage.getItem('neura_auth_user');
      var existingUser = existingRaw ? JSON.parse(existingRaw) : {};
      var photo = user.photoURL || existingUser.photoURL || localStorage.getItem('neura_user_photo') || '';
      localStorage.setItem('neura_auth_user', JSON.stringify({
        name: user.displayName || existingUser.name || (user.email ? user.email.split('@')[0] : 'Pengguna'),
        email: user.email,
        uid: user.uid,
        photoURL: photo,
        emailVerified: forcedVerified === true ? true : Boolean(user.emailVerified)
      }));
      if (photo) {
        localStorage.setItem('neura_user_photo', photo);
      }
    } catch (e) {}
  }

  function checkAccess() {
    
    if (isSpecialAuthenticated()) {
      releaseShield();
      verifyAdminSessionWithServer();
      return;
    }

    function doGuard() {
      if (isSpecialAuthenticated()) {
        releaseShield();
        return;
      }
      window.NeuraFirebase.init().then(function (fb) {
        runGuard(fb);
      }).catch(function () {
        if (!isSpecialAuthenticated()) {
          redirectToWelcome('not_logged_in');
        } else {
          releaseShield();
        }
      });
    }

    if (window.NeuraFirebase) {
      doGuard();
    } else {
      
      var waited = 0;
      var waitInterval = setInterval(function () {
        if (isSpecialAuthenticated()) {
          clearInterval(waitInterval);
          releaseShield();
          return;
        }
        waited += 100;
        if (window.NeuraFirebase) {
          clearInterval(waitInterval);
          doGuard();
        } else if (waited >= 5000) {
          clearInterval(waitInterval);
          if (!isSpecialAuthenticated()) {
            redirectToWelcome('not_logged_in');
          } else {
            releaseShield();
          }
        }
      }, 100);
    }
  }

  if (isSpecialAuthenticated()) {
    releaseShield();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAccess);
  } else {
    checkAccess();
  }
})();
