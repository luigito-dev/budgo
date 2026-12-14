/* ========== Budgo en Android (Capacitor): avisos, widget, archivos, botón atrás y actualizaciones ==========
   Este archivo solo se usa en la app de Android (native/build.sh lo añade). La web no lo carga. */
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const core = window.capacitorExports;
  const LN = window.capacitorLocalNotifications.LocalNotifications;
  const Pref = window.capacitorPreferences.Preferences;
  const App = window.capacitorApp.App;
  const Browser = window.capacitorBrowser.Browser;
  const Bg = core.registerPlugin('Budgo');
  const Cam = core.registerPlugin('Camera');
  const REPO = 'luigito-dev/budgo';
  const APK = 'https://github.com/' + REPO + '/releases/latest/download/budgo.apk';
  const KEY = 'mipresupuesto.v1';
  const B = () => window.BUDGO;
  const T = x => (B() ? B().tr(x) : x);
  const toast = x => { try { B().toast(T(x)); } catch (e) {} };
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  const N = window.NATIVE = {
    version: '__APP_VERSION__',
    apkUrl: APK,
    update: null,

    /* ---- Datos: además de la memoria de la app, una copia en las preferencias del teléfono ---- */
    persist() { try { return Pref.set({key: 'datos', value: JSON.stringify(B().S)}).catch(() => {}); } catch (e) {} },
    onSave() {
      clearTimeout(this._p); this._p = setTimeout(() => this.persist(), 300);
      clearTimeout(this._s); this._s = setTimeout(() => { this.reschedule(); this.pushWidget(); }, 800);
    },
    async restoreIfEmpty() {
      // Si la memoria de la app quedó vacía pero hay copia en las preferencias, se recupera
      try {
        if (localStorage.getItem(KEY)) return;
        const r = await Pref.get({key: 'datos'});
        if (r && r.value) { localStorage.setItem(KEY, r.value); location.reload(); }
      } catch (e) {}
    },

    /* ---- Archivos ---- */
    async saveFile(name, text, mime) {
      try { const r = await Bg.saveFile({name, text, mime: mime || 'application/json'}); toast('Guardado en ' + (r && r.path || 'Descargas')); return 'ok'; }
      catch (e) { return 'no'; }
    },
    async photo(gallery) { const r = await Cam.getPhoto({resultType: 'base64', source: gallery ? 'PHOTOS' : 'CAMERA', quality: 80, width: 1600, height: 1600, correctOrientation: true, saveToGallery: false}); return r && r.base64String; },
    async readText(b64) { return await Bg.readText({image: b64}); },
    share(text, url) { return Bg.share({text: text + (url ? '\n' + url : ''), title: 'Budgo'}).catch(() => {}); },

    /* ---- Avisos (llegan aunque la app esté cerrada) ---- */
    async ensurePermission(silent) {
      try {
        let p = await LN.checkPermissions();
        if (p.display !== 'granted' && !silent) p = await LN.requestPermissions();
        if (p.display !== 'granted') { if (!silent) toast('Para recibir avisos, permite las notificaciones de Budgo en los Ajustes del teléfono.'); return false; }
        if (!silent) this.reschedule();
        return true;
      } catch (e) { return false; }
    },
    idOf(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 2000000000 + 1; },
    upcoming() {
      const S = B().S, now = Date.now(), horizon = now + 90 * 86400000, out = [];
      const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
      const today0 = new Date(); today0.setHours(0, 0, 0, 0);
      for (const b of S.budgets) for (const e of b.entries) {
        if (!e.rem || !e.rem.length || e.paid) continue;
        const ds = e.due || e.date; if (!ds) continue;
        const [hh, mm] = (e.remH || '09:00').split(':').map(Number);
        const day = pd(ds), diff = Math.round((day - today0) / 864e5);
        const when = diff === 0 ? T('Vence hoy') : diff === 1 ? T('Vence mañana') : diff < 0 ? T('Venció') : T('Vence ' + ds.split('-').reverse().slice(0, 2).map((v, i) => i ? ['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'][+v - 1] : String(+v)).join(' '));
        for (const before of e.rem) {
          const at = new Date(day.getFullYear(), day.getMonth(), day.getDate() - before, hh, mm).getTime();
          if (at > now + 3000 && at < horizon) {
            const left = before === 0 ? when : T(before === 1 ? 'Vence mañana' : 'Vence en ' + before + ' días');
            out.push({at, id: e.id, bid: b.id, title: '🔔 ' + e.name, body: (e.t === 'i' ? '+ ' : '− ') + B().fmt(B().eff(e)) + ' · ' + left});
          }
        }
      }
      return out.sort((a, b) => a.at - b.at).slice(0, 60);
    },
    async reschedule() {
      try {
        const pend = await LN.getPending();
        if (pend.notifications && pend.notifications.length) await LN.cancel({notifications: pend.notifications.map(n => ({id: n.id}))});
        const bb = B(), remOn = !bb || !bb.avOn || bb.avOn('rem');
        const list = remOn ? this.upcoming() : [];
        let nudge = null; try { nudge = bb && bb.coachNudge ? bb.coachNudge() : null; } catch (e) {}
        if (!list.length && !nudge) return;
        if (!(await this.ensurePermission(true))) return;
        if (nudge) {
          const at = new Date(Date.now() + 3 * 864e5); at.setHours(18, 30, 0, 0);
          try { await LN.schedule({notifications: [{id: 7777, title: 'Budgo', body: nudge, schedule: {at, allowWhileIdle: true}, channelId: 'pagos', smallIcon: 'ic_stat_notify', iconColor: '#1240E0'}]}); } catch (e) {}
        }
        for (const x of list) {
          try {
            await LN.schedule({notifications: [{
              id: this.idOf(x.id + x.at), title: x.title, body: x.body,
              schedule: {at: new Date(x.at), allowWhileIdle: true}, channelId: 'pagos',
              actionTypeId: 'PAGO', extra: {id: x.id, bid: x.bid}, smallIcon: 'ic_stat_notify', iconColor: '#1240E0'
            }]});
          } catch (e) { console.warn('aviso', e); }
        }
      } catch (e) { console.warn('avisos', e); }
    },
    async testNotification() {
      if (!(await this.ensurePermission(false))) return;
      await LN.schedule({notifications: [{id: 99, title: '🔔 Budgo', body: T('¡Funciona! Así te avisaré aunque la app esté cerrada.'), schedule: {at: new Date(Date.now() + 10000), allowWhileIdle: true}, channelId: 'pagos', smallIcon: 'ic_stat_notify', iconColor: '#1240E0'}]});
      toast('Cierra la app: en 10 segundos te llega el aviso de prueba.');
    },
    markPaid(id) {
      const S = B().S;
      for (const b of S.budgets) { const e = b.entries.find(x => x.id === id); if (e) { e.paid = true; B().save(); B().render(); toast('Marcado como pagado'); return; } }
    },
    notifSheet() {
      this._sheet(T('Avisos'), `<p class="sample">${esc(T('Te llegan aunque la app esté cerrada o el teléfono bloqueado. Toca ⋮ en un gasto y escoge 🔔 Recordatorio.'))}</p>
        <p class="sample" id="nState"></p>
        <div class="slist"><button type="button" class="sopt" id="nPerm"><span>${esc(T('Permitir avisos'))}</span></button>
        <button type="button" class="sopt" id="nTest"><span>${esc(T('Probar un aviso'))}</span></button></div>`);
      LN.checkPermissions().then(p => { const s = $('nState'); if (s) s.textContent = T(p.display === 'granted' ? '✓ Avisos permitidos' : '⚠️ Los avisos no están permitidos todavía'); }).catch(() => {});
      $('nPerm').onclick = async () => { if (await this.ensurePermission(false)) { toast('Avisos permitidos 🔔'); this.notifSheet(); } };
      $('nTest').onclick = () => this.testNotification();
    },

    /* ---- Widget ---- */
    pushWidget() { try { return Bg.updateWidget({data: JSON.stringify(B().widgetData())}).catch(() => {}); } catch (e) {} },
    handleAction(a) { if (a === 'gasto' || a === 'ingreso') setTimeout(() => B().open(a), 200); },

    /* ---- Actualizaciones ---- */
    newer(a, b) { const pa = a.replace(/^v/, '').split('.').map(Number), pb = b.replace(/^v/, '').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; } return false; },
    async checkUpdate(manual) {
      if (!/^\d/.test(this.version)) { if (manual) toast('Versión de prueba'); return; }
      try {
        const r = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {cache: 'no-store'});
        if (!r.ok) throw 0; const j = await r.json(); const tag = (j.tag_name || '').replace(/^v/, '');
        if (tag && this.newer(tag, this.version)) { this.update = tag; this.showBanner(); }
        else if (manual) toast('Ya tienes la versión más reciente ✓');
      } catch (e) { if (manual) toast('No pude revisar ahora. ¿Tienes internet?'); }
    },
    download() { Browser.open({url: APK}); toast('Cuando termine de bajar, abre el archivo para instalar la versión nueva. Tus datos se quedan.'); },
    showBanner() {
      if (!this.update || $('updBan') || this._banHidden) return;
      const b = document.createElement('div'); b.id = 'updBan'; b.className = 'updban';
      b.innerHTML = `<span>✨ ${esc(T('Hay una versión nueva'))} (${esc(this.update)})</span><button type="button" id="updGo">${esc(T('Actualizar'))}</button><button type="button" id="updX" aria-label="${esc(T('Cerrar'))}">✕</button>`;
      document.body.appendChild(b);
      $('updGo').onclick = () => { this.download(); b.remove(); };
      $('updX').onclick = () => { this._banHidden = true; b.remove(); };
    },
    updateSheet() {
      this._sheet(T('Versión') + ' ' + this.version, `<p class="sample">${esc(T(this.update ? 'Hay una versión nueva' : 'Las mejoras nuevas se instalan encima sin perder tus datos.'))}${this.update ? ': ' + esc(this.update) : ''}</p>
        <div class="slist"><button type="button" class="sopt" id="vAct"><span>${esc(T(this.update ? 'Actualizar' : 'Buscar actualización'))}</span></button></div>`);
      $('vAct').onclick = () => this.update ? this.download() : this.checkUpdate(true).then(() => { if (this.update) this.updateSheet(); });
    },

    /* Pantalla pequeña de ajustes (misma forma que las de Ajustes) */
    _sheet(title, body) {
      let el = $('nsk'); if (!el) { el = document.createElement('div'); el.id = 'nsk'; el.className = 'np cpk'; document.body.appendChild(el); }
      el.innerHTML = `<div class="npbg" data-nx></div><div class="npbox" role="dialog" aria-modal="true"><div class="nphd"><button type="button" class="npback" data-nx aria-label="Cerrar">←</button><b>${esc(title)}</b><span></span></div>${body}</div>`;
      el.hidden = false; el.querySelectorAll('[data-nx]').forEach(x => x.onclick = () => { el.hidden = true; el.innerHTML = ''; });
    },
    closeSheet() { const el = $('nsk'); if (el && !el.hidden) { el.hidden = true; el.innerHTML = ''; return true; } return false; },

    /* ---- Arranque ---- */
    async start() {
      await this.restoreIfEmpty();
      document.documentElement.classList.add('native');
      try {
        await LN.createChannel({id: 'pagos', name: 'Pagos y recordatorios', description: 'Avisos de tus pagos', importance: 5, visibility: 1, vibration: true});
        await LN.registerActionTypes({types: [{id: 'PAGO', actions: [{id: 'pagado', title: '✓ ' + T('Marcar como pagado')}]}]});
        LN.addListener('localNotificationActionPerformed', ev => {
          const ex = (ev.notification || {}).extra || {};
          if (ev.actionId === 'pagado' && ex.id) this.markPaid(ex.id);
        });
      } catch (e) { console.warn(e); }
      // Botón de atrás de Android: cierra lo que esté abierto; si no hay nada, minimiza
      App.addListener('backButton', () => { if (this.closeSheet()) return; if (!B().goBack()) App.minimizeApp(); });
      App.addListener('pause', () => this.persist());
      App.addListener('resume', () => { this.pushWidget(); this.reschedule(); });
      window.addEventListener('widgetAction', e => this.handleAction(e.action));
      try { const r = await Bg.getPendingAction(); if (r && r.action) this.handleAction(r.action); } catch (e) {}
      this.persist(); this.pushWidget(); this.reschedule();
      // La primera vez pide permiso para los avisos (después de la bienvenida)
      setTimeout(() => { try { if (!B().S.askedNotif && $('wel').hidden && $('lock').hidden) { B().S.askedNotif = 1; B().save(); this.ensurePermission(false); } } catch (e) {} }, 2500);
      setTimeout(() => this.checkUpdate(false), 4000);
    }
  };
  N.start();
})();
