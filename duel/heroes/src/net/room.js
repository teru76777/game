// Finds the other player by a six digit room number and carries messages both ways. PeerJS introduces the two browsers, after
// that they talk directly. Messages may get lost: each one repeats whatever the other side has not confirmed yet.
import { VERSION } from '../core/const.js';
const FAIL = { 'peer-unavailable': '找不到這個房號，請確認房主還開著房間。', 'unavailable-id': '房號剛好重複，請再開一次。', network: '連不到配對伺服器，請檢查網路後再試。', 'server-error': '配對伺服器暫時沒有回應，請等一下再試。', webrtc: '你們的網路沒辦法直接連線，換一個網路再試（例如手機熱點）。', 'browser-incompatible': '這個瀏覽器不支援連線，請用 Chrome 或 Edge。' };
let lib = null;
const library = () => lib ||= new Promise((ok, no) => { if (self.Peer) return ok(); const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); });

export class Room {
  // say(text, code) shows progress; hello() is what the other side must know before a match; start(theirs) begins one; hear(match message) ; gone(text) ends it
  constructor(on) { this.on = on; this.gen = 0; this.reset(); }
  reset() { Object.assign(this, { peer: null, link: null, guest: false, code: '', ready: 0, run: 0, seen: null, rtt: null, last: 0 }); }
  get open() { return !!this.peer; }
  async enter(code) {
    this.leave(); const gen = ++this.gen, mine = () => gen === this.gen, guest = !!code;
    this.guest = guest; this.code = code || String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); this.ready = 1;
    this.on.say(guest ? '正在加入 ' + this.code + '…' : '正在開房間…');
    try { await library(); } catch { if (mine()) this.fail('連線元件載入失敗，請重新整理。'); return; }
    if (!mine()) return;
    const id = 'hero-fight-' + this.code, opt = { debug: 0, ...self.PEER_OPT }, peer = this.peer = guest ? new self.Peer(opt) : new self.Peer(id, opt);
    const invite = () => { clearTimeout(this.timer); this.on.say('把房號傳給朋友，等他加入', this.code); };
    // Someone found the room but could not get through: the room stays open under the same number.
    const drop = () => { const l = this.link; this.link = null; try { l?.close(); } catch {} invite(); };
    const limit = () => { clearTimeout(this.timer); this.timer = setTimeout(() => { if (!mine() || this.run) return; if (!guest && this.link && !this.beat) drop(); else this.fail(this.link ? '找到房間了，但兩邊的網路沒辦法直接連上。換個網路再試，例如手機熱點。' : '等太久沒有連上，請檢查網路後再試。'); }, 20000); };
    limit();
    const bind = link => {
      this.link = link; limit();
      const up = () => { if (!mine() || this.beat) return; this.last = performance.now(); this.on.say('連上了，準備開打…'); this.beat = setInterval(() => { if (!mine()) return; if (performance.now() - this.last > 12000) return this.fail('對方斷線了。'); this.send(); }, 50); };
      link.on('open', up); link.on('data', d => { if (mine()) { up(); this.take(d); } }); link.on('close', () => { if (!mine() || this.link !== link) return; if (!guest && !this.beat) drop(); else this.fail('對方離開了。'); }); if (link.open) up();
    };
    peer.on('open', () => { if (!mine() || this.link) return; if (guest) bind(peer.connect(id, { reliable: false, serialization: 'json' })); else invite(); });
    peer.on('connection', link => { if (!mine()) return; if (this.link && this.link !== link) { link.on('open', () => { link.send({ full: 1 }); setTimeout(() => link.close(), 500); }); return; } bind(link); });
    peer.on('error', e => { if (mine() && !guest && !this.run && this.link && !this.beat) return drop(); if (mine() && (!this.run || e.type === 'webrtc')) this.fail(FAIL[e.type] || '連線失敗，請再試一次。'); });
    peer.on('disconnected', () => { if (mine() && !peer.destroyed) try { peer.reconnect(); } catch {} });
  }
  // One whole message; called every tick while playing, and by a slow timer so a hidden tab stays connected.
  send() {
    if (!this.link?.open) return;
    const fresh = this.ready > this.run || this.seen?.g !== this.run, m =            // repeated until they have started too
      { v: VERSION, n: this.ready, g: this.run, t: Math.round(performance.now()), e: this.seen?.t || 0, h: fresh ? this.on.hello() : 0, r: this.run ? this.on.message() : 0 };
    try { this.link.send(m); } catch {}
  }
  take(m) {
    if (!m || typeof m !== 'object') return;
    if (m.full) return this.fail('這個房間已經有兩個人了。');
    if (m.v !== VERSION) return this.fail('兩邊的遊戲版本不一樣，請兩邊都重新整理再連。');
    this.last = performance.now(); if (m.e) { const r = this.last - m.e; if (r >= 0 && r < 9999) this.rtt = this.rtt === null ? r : this.rtt * 0.9 + r * 0.1; }
    this.seen = m; if (m.h && m.n > this.run) this.theirs = m.h;
    if (this.ready > this.run && m.n >= this.ready && this.theirs) { this.run = this.ready; clearTimeout(this.timer); this.on.start(this.theirs); this.theirs = null; }
    if (this.run && m.g === this.run && m.r) this.on.hear(m.r);
  }
  // Both have to ask for another match.
  again() { if (this.ready === this.run) this.ready++; }
  get asked() { return !!this.seen && this.seen.n > this.run; }
  fail(text) { this.leave(); this.on.gone(text); }
  leave() { this.gen++; clearTimeout(this.timer); clearInterval(this.beat); this.beat = null; const p = this.peer; try { this.link?.close(); } catch {} this.reset(); this.theirs = null; if (p) setTimeout(() => p.destroy(), 60); }
}
