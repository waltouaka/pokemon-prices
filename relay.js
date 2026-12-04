// Live relay between control rooms and OBS overlays.
// Uses public MQTT brokers over secure websockets (no daily message cap) and remembers the
// last message per topic ("retained"), so an overlay that reloads gets the current state right away.
// Built to run for hours: it stays connected to TWO brokers at once, publishes to both and listens on both,
// so if one broker hiccups or goes down mid-stream the other still delivers. Each one reconnects on its own.
// Usage: Relay.pub(topic, obj, { retain: true }) · Relay.sub(topic, obj => ...)
window.Relay = window.Relay || (() => {
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const LIBS = ['https://cdn.jsdelivr.net/npm/mqtt@5/dist/mqtt.min.js', 'https://unpkg.com/mqtt@5/dist/mqtt.min.js'];
  const subs = new Map();   // topic -> [callbacks]
  const seen = new Map();   // topic -> { body, at }: the same message arriving from both brokers is delivered once
  const mine = new Map();   // topic -> last retained body WE published: re-sent to a broker when it reconnects, so neither broker keeps an old state
  let clients = [], started = null;

  const loadLib = (i = 0) => window.mqtt ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = LIBS[i];
    s.onload = res; s.onerror = () => (i + 1 < LIBS.length ? loadLib(i + 1).then(res, rej) : rej(new Error('mqtt lib')));
    document.head.appendChild(s);
  });

  function deliver(t, buf) {
    const body = buf.toString(), prev = seen.get(t), now = Date.now();
    if (prev && prev.body === body && now - prev.at < 10000) return;
    seen.set(t, { body, at: now });
    let m; try { m = JSON.parse(body); } catch (_) { return; }
    (subs.get(t) || []).forEach(cb => { try { cb(m); } catch (_) {} });
  }

  function start() {
    if (started) return started;
    started = loadLib().then(() => {
      clients = BROKERS.map(url => {
        const c = window.mqtt.connect(url, { clientId: 'outlaw_' + Math.random().toString(36).slice(2, 10), clean: true, reconnectPeriod: 4000, connectTimeout: 10000, keepalive: 30 });
        c.on('connect', () => {
          for (const t of subs.keys()) c.subscribe(t, { qos: 0 });
          for (const [t, body] of mine) c.publish(t, body, { qos: 0, retain: true });
        });
        c.on('message', deliver);
        c.on('error', () => {});
        return c;
      });
      return clients;
    }).catch(() => { started = null; return []; });
    return started;
  }
  // wait (briefly) until at least one broker is connected
  const anyReady = () => start().then(cs => new Promise(res => {
    if (!cs.length) return res([]);
    const t0 = Date.now();
    (function check() {
      const up = cs.filter(c => c.connected);
      if (up.length || Date.now() - t0 > 10000) return res(up);
      setTimeout(check, 150);
    })();
  }));

  // when the tab comes back (laptop sleep, OBS hidden scene), make sure we're still connected
  document.addEventListener('visibilitychange', () => { if (!document.hidden) clients.forEach(c => { if (!c.connected) try { c.reconnect(); } catch (_) {} }); });
  window.addEventListener('online', () => clients.forEach(c => { if (!c.connected) try { c.reconnect(); } catch (_) {} }));

  return {
    sub(topic, cb) {
      if (!subs.has(topic)) subs.set(topic, []);
      subs.get(topic).push(cb);
      start().then(cs => cs.forEach(c => c.connected && c.subscribe(topic, { qos: 0 })));
    },
    pub(topic, obj, opts = {}) {
      const body = JSON.stringify(obj);
      if (opts.retain) mine.set(topic, body);
      return anyReady().then(up => {
        if (!up.length) throw new Error('relay offline');
        return Promise.any(up.map(c => new Promise((res, rej) => c.publish(topic, body, { qos: 0, retain: !!opts.retain }, err => err ? rej(err) : res(true)))));
      });
    },
  };
})();
