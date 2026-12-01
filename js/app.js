const $ = s => document.querySelector(s);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let mode = 'single', G = null, C = { ch: [], ro: [], me: [] };
const CT = { 0: 'texte', 2: 'vocal', 4: 'catégorie', 5: 'annonces', 13: 'stage', 15: 'forum' };
const toast = (m, e) => { const t = $('#toast'); t.textContent = m; t.className = 'toast show' + (e ? ' err' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = 'toast', 3200); };
const g = () => '/guilds/' + G, call = (...a) => API.call(...a);
const F = (k, l, t = 'text', o = {}) => ({ k, l, t, ...o });
const CH = F('c', 'Salon', 'channel'), MS = F('m', 'ID du message'), MB = F('u', 'Membre (ID ou nom)', 'member'), RS = F('r', 'Rôle', 'role'), RE = F('why', 'Raison (optionnel)');
const ok = () => 'Fait ✅';
const uid = v => (v.u.match(/\d{15,}/) || [v.u])[0];
const clr = h => parseInt(h.slice(1), 16);

const GROUPS = [
{ n: '💬 Messages', a: [
 { l: 'Envoyer un message', f: [CH, F('m', 'Message', 'area')], r: async v => { await call('POST', `/channels/${v.c}/messages`, { content: v.m }); return ok(); } },
 { l: "Annonce (embed)", f: [CH, F('ti', 'Titre'), F('d', 'Description', 'area'), F('co', 'Couleur', 'color', { def: '#5865f2' }), F('im', 'Image (URL)'), F('th', 'Miniature (URL)'), F('ft', 'Pied de page'), F('ping', '@everyone', 'check')],
   r: async v => { const e = { title: v.ti, description: v.d, color: clr(v.co) }; if (v.im) e.image = { url: v.im }; if (v.th) e.thumbnail = { url: v.th }; if (v.ft) e.footer = { text: v.ft }; await call('POST', `/channels/${v.c}/messages`, { content: v.ping ? '@everyone' : undefined, embeds: [e] }); return ok(); } },
 { l: 'Lire les derniers messages', f: [CH, F('n', 'Nombre', 'number', { def: 15 })], r: async v => (await call('GET', `/channels/${v.c}/messages?limit=${Math.min(100, v.n || 15)}`)).reverse().map(m => `[${new Date(m.timestamp).toLocaleString()}] ${m.author.username}: ${m.content} (${m.id})`).join('\n') },
 { l: 'Modifier un message du bot', f: [CH, MS, F('m', 'Nouveau texte', 'area')], r: async v => { await call('PATCH', `/channels/${v.c}/messages/${v.id}`, { content: v.m }); return ok(); } },
 { l: 'Supprimer un message', f: [CH, MS], d: 1, r: async v => { await call('DELETE', `/channels/${v.c}/messages/${v.id}`); return ok(); } },
 { l: 'Épingler / désépingler', f: [CH, MS, F('on', 'Épingler (sinon désépingler)', 'check', { def: true })], r: async v => { await call(v.on ? 'PUT' : 'DELETE', `/channels/${v.c}/pins/${v.id}`); return ok(); } },
 { l: 'Ajouter une réaction', f: [CH, MS, F('e', 'Emoji (ex: 👍)')], r: async v => { await call('PUT', `/channels/${v.c}/messages/${v.id}/reactions/${encodeURIComponent(v.e)}/@me`); return ok(); } },
 { l: 'Envoyer un MP', f: [MB, F('m', 'Message', 'area')], r: async v => { const dm = await call('POST', '/users/@me/channels', { recipient_id: uid(v) }); await call('POST', `/channels/${dm.id}/messages`, { content: v.m }); return ok(); } }
]},
{ n: '🧹 Modération', a: [
 { l: 'Nettoyer un salon', f: [CH, F('n', 'Nombre (1-100)', 'number', { def: 10 })], d: 1, r: async v => { const ms = await call('GET', `/channels/${v.c}/messages?limit=${Math.min(100, Math.max(1, v.n))}`); const lim = Date.now() - 13.5 * 864e5; const ids = ms.filter(m => new Date(m.timestamp) > lim).map(m => m.id); if (!ids.length) throw new Error('Aucun message de moins de 14 jours.'); if (ids.length === 1) await call('DELETE', `/channels/${v.c}/messages/${ids[0]}`); else await call('POST', `/channels/${v.c}/messages/bulk-delete`, { messages: ids }); return ids.length + ' messages supprimés'; } },
 { l: 'Expulser (kick)', f: [MB, RE], d: 1, r: async v => { await call('DELETE', `${g()}/members/${uid(v)}`, null, v.why); return ok(); } },
 { l: 'Bannir', f: [MB, F('days', 'Supprimer ses messages (jours, 0-7)', 'number', { def: 0 }), RE], d: 1, r: async v => { await call('PUT', `${g()}/bans/${uid(v)}`, { delete_message_seconds: Math.min(7, v.days) * 86400 }, v.why); return ok(); } },
 { l: 'Débannir', f: [F('u', 'ID de l\'utilisateur'), RE], r: async v => { await call('DELETE', `${g()}/bans/${uid(v)}`, null, v.why); return ok(); } },
 { l: 'Mute temporaire (timeout)', f: [MB, F('min', 'Minutes (0 = lever)', 'number', { def: 10 }), RE], r: async v => { await call('PATCH', `${g()}/members/${uid(v)}`, { communication_disabled_until: v.min > 0 ? new Date(Date.now() + v.min * 6e4).toISOString() : null }, v.why); return ok(); } },
 { l: 'Changer un pseudo', f: [MB, F('nk', 'Nouveau pseudo (vide = reset)')], r: async v => { await call('PATCH', `${g()}/members/${uid(v)}`, { nick: v.nk || null }); return ok(); } },
 { l: 'Liste des bannis', f: [], r: async () => (await call('GET', `${g()}/bans?limit=100`)).map(b => `${b.user.username} · ${b.user.id} · ${b.reason || '-'}`).join('\n') || 'Aucun banni' }
]},
{ n: '👥 Membres & rôles', a: [
 { l: 'Liste des membres', f: [], r: async () => (await call('GET', `${g()}/members?limit=1000`)).map(m => `${m.nick || m.user.username} · ${m.user.id}${m.user.bot ? ' 🤖' : ''}`).join('\n') },
 { l: 'Donner un rôle', f: [MB, RS], r: async v => { await call('PUT', `${g()}/members/${uid(v)}/roles/${v.r}`); return ok(); } },
 { l: 'Retirer un rôle', f: [MB, RS], r: async v => { await call('DELETE', `${g()}/members/${uid(v)}/roles/${v.r}`); return ok(); } },
 { l: 'Créer un rôle', f: [F('nm', 'Nom'), F('co', 'Couleur', 'color', { def: '#5865f2' }), F('ho', 'Afficher séparément', 'check'), F('me', 'Mentionnable', 'check')], r: async v => { await call('POST', `${g()}/roles`, { name: v.nm, color: clr(v.co), hoist: v.ho, mentionable: v.me }); return ok(); } },
 { l: 'Supprimer un rôle', f: [RS], d: 1, r: async v => { await call('DELETE', `${g()}/roles/${v.r}`); return ok(); } },
 { l: 'Liste des rôles', f: [], r: async () => C.ro.map(r => `${r.name} · ${r.id}`).join('\n') }
]},
{ n: '📁 Salons', a: [
 { l: 'Créer un salon', f: [F('nm', 'Nom'), F('ty', 'Type', 'select', { o: [['0', 'Texte'], ['2', 'Vocal'], ['4', 'Catégorie'], ['5', 'Annonces'], ['15', 'Forum']] }), F('tp', 'Sujet (texte)'), F('p', 'Catégorie parente', 'channel', { any: 1, opt: 1 })], r: async v => { await call('POST', `${g()}/channels`, { name: v.nm, type: +v.ty, topic: v.tp || undefined, parent_id: v.p || undefined }); return ok(); } },
 { l: 'Renommer / modifier un salon', f: [F('c', 'Salon', 'channel', { any: 1 }), F('nm', 'Nouveau nom'), F('tp', 'Nouveau sujet'), F('sl', 'Mode lent (secondes)', 'number', { def: 0 })], r: async v => { const b = { rate_limit_per_user: v.sl }; if (v.nm) b.name = v.nm; if (v.tp) b.topic = v.tp; await call('PATCH', `/channels/${v.c}`, b); return ok(); } },
 { l: 'Supprimer un salon', f: [F('c', 'Salon', 'channel', { any: 1 })], d: 1, r: async v => { await call('DELETE', `/channels/${v.c}`); return ok(); } },
 { l: 'Créer une invitation', f: [CH, F('age', 'Durée (heures, 0 = infinie)', 'number', { def: 24 }), F('uses', 'Utilisations max (0 = ∞)', 'number', { def: 0 })], r: async v => 'https://discord.gg/' + (await call('POST', `/channels/${v.c}/invites`, { max_age: v.age * 3600, max_uses: v.uses })).code },
 { l: 'Liste des salons', f: [], r: async () => C.ch.map(c => `${c.name} (${CT[c.type] || c.type}) · ${c.id}`).join('\n') }
]},
{ n: '⚙️ Serveur', a: [
 { l: 'Infos du serveur', f: [], r: async () => { const s = await call('GET', `${g()}?with_counts=true`); return `Nom : ${s.name}\nID : ${s.id}\nMembres : ${s.approximate_member_count}\nEn ligne : ${s.approximate_presence_count}\nBoost niveau : ${s.premium_tier}\nRôles : ${s.roles.length}\nEmojis : ${s.emojis.length}`; } },
 { l: 'Renommer le serveur', f: [F('nm', 'Nouveau nom')], r: async v => { await call('PATCH', g(), { name: v.nm }); await loadGuilds(); return ok(); } },
 { l: 'Invitations actives', f: [], r: async () => (await call('GET', `${g()}/invites`)).map(i => `discord.gg/${i.code} · ${i.uses} usages · par ${i.inviter?.username || '?'}`).join('\n') || 'Aucune' },
 { l: 'Emojis du serveur', f: [], r: async () => (await call('GET', `${g()}/emojis`)).map(e => `:${e.name}: · ${e.id}`).join('\n') || 'Aucun' },
 { l: 'Créer un webhook', f: [CH, F('nm', 'Nom', 'text', { def: 'BotDeck' })], r: async v => { const w = await call('POST', `/channels/${v.c}/webhooks`, { name: v.nm }); return `URL (secrète, ne la partage pas) :\nhttps://discord.com/api/webhooks/${w.id}/${w.token}`; } },
 { l: 'Faire quitter le bot ce serveur', f: [], d: 1, r: async () => { await call('DELETE', `/users/@me/guilds/${G}`); location.reload(); } }
]},
{ n: '🔗 Code pour ton bot', a: [
 { l: 'Envoyer un message (code)', f: [CH], r: async v => `await fetch("https://discord.com/api/v10/channels/${v.c}/messages", {\n  method: "POST",\n  headers: { "Authorization": "Bot TON_TOKEN", "Content-Type": "application/json" },\n  body: JSON.stringify({ content: "Salut !" })\n});` },
 { l: 'Ajouter un rôle (code)', f: [MB, RS], r: async v => `await fetch("https://discord.com/api/v10/guilds/${G}/members/${uid(v)}/roles/${v.r}", {\n  method: "PUT",\n  headers: { "Authorization": "Bot TON_TOKEN" }\n});` }
]}];

function fieldEl(f) {
  const w = el('div'); w.append(Object.assign(el('label', '', f.l)));
  let i;
  if (f.t === 'area') { i = el('textarea'); i.rows = 3; }
  else if (f.t === 'select') { i = el('select'); i.add(new Option('— sélectionner —', '')); f.o.forEach(([v, t]) => i.add(new Option(t, v))); }
  else if (['channel', 'role'].includes(f.t)) { i = el('select'); i.dataset.k = f.t; i.dataset.any = f.any || ''; i.dataset.opt = f.opt || ''; }
  else { i = el('input'); i.type = f.t === 'member' ? 'text' : f.t === 'check' ? 'checkbox' : f.t; if (f.t === 'member') i.setAttribute('list', 'memberList'); }
  if (f.def != null) f.t === 'check' ? i.checked = f.def : i.value = f.def;
  i.dataset.f = f.k; i.dataset.t = f.t; w.append(i); return w;
}
function val(card) { const v = {}; card.querySelectorAll('[data-f]').forEach(i => { const t = i.dataset.t; v[i.dataset.f] = t === 'check' ? i.checked : t === 'number' ? +i.value || 0 : i.value; }); return v; }
function fill() {
  document.querySelectorAll('select[data-k]').forEach(s => {
    const old = s.value; s.innerHTML = '';
    if (s.dataset.opt) s.add(new Option('— aucune —', ''));
    if (s.dataset.k === 'channel') C.ch.filter(c => s.dataset.any ? true : [0, 5].includes(c.type)).forEach(c => s.add(new Option((c.type === 4 ? '📁 ' : '#') + c.name, c.id)));
    else C.ro.forEach(r => s.add(new Option('@' + r.name, r.id)));
    if (old) s.value = old;
  });
}
async function loadCache() {
  C.ch = (await call('GET', `${g()}/channels`)).sort((a, b) => a.position - b.position);
  C.ro = (await call('GET', `${g()}/roles`)).sort((a, b) => b.position - a.position);
  fill();
  try { const m = await call('GET', `${g()}/members?limit=1000`); $('#memberList').innerHTML = ''; m.forEach(x => $('#memberList').append(new Option(x.nick || x.user.username, x.user.id))); } catch { }
}
function show(i) {
  document.querySelectorAll('.tab').forEach((t, k) => t.classList.toggle('active', k === i));
  const main = $('#main'); main.innerHTML = ''; main.append(el('h2', '', GROUPS[i].n)); const grid = el('div', 'grid'); main.append(grid);
  GROUPS[i].a.forEach(a => {
    const c = el('div', 'act' + (a.d ? ' dng' : '')); c.append(el('h3', '', a.l)); a.f.forEach(f => c.append(fieldEl(f)));
    const out = el('pre'); out.classList.add('hidden');
    const b = el('button', 'primary', a.d ? 'Exécuter ⚠️' : 'Exécuter');
    b.onclick = async () => {
      if (a.d && !confirm('Confirmer : ' + a.l + ' ?')) return;
      b.disabled = true;
      try { const r = await a.r(val(c)); out.textContent = typeof r === 'string' ? r : JSON.stringify(r, null, 2); out.classList.remove('hidden'); toast('OK ✅'); if (/Créer|Supprimer|Renommer|Modifier/.test(a.l)) loadCache().catch(() => { }); }
      catch (e) { out.textContent = '❌ ' + e.message; out.classList.remove('hidden'); toast(e.message, true); }
      b.disabled = false;
    };
    c.append(b, out); grid.append(c);
  });
  fill();
}
async function loadGuilds() {
  const gs = await call('GET', '/users/@me/guilds'); if (!gs.length) throw new Error("Le bot n'est dans aucun serveur.");
  const s = $('#guildSelect'); s.innerHTML = ''; (mode === 'single' ? [gs[0]] : gs).forEach(x => s.add(new Option(x.name, x.id)));
  s.classList.toggle('hidden', mode === 'single'); if (!G) G = s.value; else s.value = G;
}
document.querySelectorAll('.opt').forEach(b => b.onclick = () => { document.querySelectorAll('.opt').forEach(x => x.classList.remove('active')); b.classList.add('active'); mode = b.dataset.mode; });
$('#connectBtn').onclick = async () => {
  $('#loginError').textContent = '';
  const token = $('#token').value.trim();
  if (!token) { $('#loginError').textContent = 'Colle le token de ton bot.'; return; }
  $('#connectBtn').disabled = true;
  $('#connectBtn').textContent = 'Connexion du bot…';
  API.sessionId = crypto.randomUUID();
  try {
    const session = await API.session('start', token);
    $('#token').value = '';
    API.startHeartbeat();
    const me = await call('GET', '/users/@me');
    $('#botName').textContent = me.username; $('#botId').textContent = 'ID ' + me.id;
    $('#botAvatar').src = me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png` : 'https://cdn.discordapp.com/embed/avatars/0.png';
    G = null; await loadGuilds(); await loadCache();
    const nav = $('#nav'); nav.innerHTML = ''; GROUPS.forEach((x, i) => { const b = el('button', 'tab', x.n); b.onclick = () => show(i); nav.append(b); });
    $('.connection-pill').innerHTML = '<i></i> BOT EN LIGNE';
    $('#login').classList.remove('active'); $('#app').classList.add('active'); show(0);
  } catch (e) {
    await API.stopSession();
    $('#loginError').textContent = 'Connexion impossible : ' + e.message;
  } finally {
    $('#connectBtn').disabled = false;
    $('#connectBtn').innerHTML = '<span>Ouvrir BotDeck</span><span class="button-arrow">↗</span>';
  }
};
$('#guildSelect').onchange = async e => { G = e.target.value; await loadCache(); show([...document.querySelectorAll('.tab')].findIndex(t => t.classList.contains('active'))); };
$('#logoutBtn').onclick = async () => { await API.stopSession(); $('#token').value = ''; $('.connection-pill').innerHTML = '<i></i> SESSION INACTIVE'; $('#app').classList.remove('active'); $('#login').classList.add('active'); };

window.addEventListener('pagehide', () => { if (API.sessionId) { const body = JSON.stringify({ sessionId: API.sessionId }); navigator.sendBeacon('/session/stop', new Blob([body], { type: 'application/json' })); } });
