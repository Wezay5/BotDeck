const API = {
  sessionId: null,
  heartbeatTimer: null,
  async session(action, token) {
    const response = await fetch('/session/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: this.sessionId, token })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Impossible de gérer la session du bot.');
    return data;
  },
  startHeartbeat() {
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      if (this.sessionId) this.session('heartbeat').catch(() => {});
    }, 4000);
  },
  async stopSession() {
    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
    if (!this.sessionId) return;
    const id = this.sessionId;
    this.sessionId = null;
    try {
      await fetch('/session/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: id }),
        keepalive: true
      });
    } catch {}
  },
  call: async function(method, path, body, reason) {
    if (!this.sessionId) throw new Error('Session expirée. Reconnecte le bot.');
    const headers = { 'X-BotDeck-Session': this.sessionId };
    if (body !== undefined && body !== null) headers['Content-Type'] = 'application/json';
    if (reason) headers['X-Audit-Log-Reason'] = encodeURIComponent(reason);
    let response;
    try {
      response = await fetch('/discord' + path, {
        method, headers,
        body: body !== undefined && body !== null ? JSON.stringify(body) : undefined
      });
    } catch {
      throw new Error('Serveur BotDeck inaccessible. Lance start.bat ou npm start.');
    }
    if (response.status === 204) return null;
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data.retry_after ? 'Réessaie dans ' + data.retry_after + ' secondes.' : (data.message || 'Erreur HTTP ' + response.status);
      throw new Error(detail);
    }
    return data;
  }
};
