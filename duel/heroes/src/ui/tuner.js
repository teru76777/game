// Live number editor. It lists the kit's own data, so a new character gets its panel for free.
import { STAGE } from '../core/const.js';
const NAMES = { width: '地圖寬度', zoom: '鏡頭最近倍率', hitRecovery: '打中後的後搖 秒', apart: '兩人最遠距離', fall: '空中下墜速度／秒', open: '開場 格', charge: '蓄力最長 秒', fullRange: '蓄滿距離', fullDamage: '蓄滿傷害', top: '踢到多高', pause: '第一下停頓 格', to: '升到多高', wallBack: '撞牆彈回距離', wallTime: '撞牆彈回 秒', wallLift: '撞牆彈起高度', hp: '血量', walk: '走路速度／秒', jump: '起跳速度／秒', range: '距離', speed: '速度／秒', damage: '傷害', startup: '前搖 秒', active: '判定 秒', recovery: '後搖 秒', stun: '對手硬直 秒', push: '推開', cost: '耗能', mark: '標記 秒', height: '高度', missingBonus: '殘血加成 倍', relock: '同招間隔 秒', shield: '護盾', shieldTime: '護盾 秒', lifesteal: '吸血 比例', lifestealTime: '吸血 秒', slow: '緩速 比例', slowTime: '緩速 秒', reveal: '顯形 秒', distance: '擊退距離', seconds: '持續 秒', bounce: '落地彈起 秒', block: '防禦硬直 秒', chip: '防禦後傷害 比例', trip: '絆倒距離', safe: '無敵 秒', blows: '連打次數', blowDamage: '連打每下傷害', lastDamage: '最後一擊傷害', step: '前進距離', rise: '跳起高度', airtime: '滯空 秒', takeoff: '離地前 秒', fling: '擊飛距離', flingTime: '擊飛 秒', lift: '擊飛高度', gap: '下一段間隔 秒', hold: '抓住 秒', escape: '可拆摔 秒' };
const store = 'heroes.numbers.2';
const pick = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => typeof v === 'number' && k !== 'freeze'));
const groups = kit => [['場地', STAGE], ['基本', kit.stats], ...[kit.arts || {}, kit.data, kit.moves, kit.normals].flatMap(o => Object.values(o).map(d => [d.label, d]))];
export class Tuner {
  constructor(box, kit) {
    this.box = box; this.kit = kit; this.base = groups(kit).map(([, o]) => pick(o));
    try { const s = JSON.parse(localStorage.getItem(store + kit.id)); if (s) groups(kit).forEach(([n, o]) => { for (const k in s[n] || {}) if (typeof o[k] === 'number' && isFinite(s[n][k])) o[k] = s[n][k]; }); } catch {}
    this.render();
  }
  changed() { return groups(this.kit).flatMap(([n, o], i) => Object.keys(this.base[i]).filter(k => o[k] !== this.base[i][k]).map(k => [n, k, this.base[i][k], o[k]])); }
  // Every number in a fixed order, for playing online with one side's values.
  all() { return groups(this.kit).map(([, o]) => pick(o)); }
  use(list) { groups(this.kit).forEach(([, o], i) => { for (const k in list?.[i] || {}) if (typeof o[k] === 'number' && Number.isFinite(list[i][k])) o[k] = list[i][k]; }); }
  save() { const s = {}; for (const [n, k, , v] of this.changed()) (s[n] ||= {})[k] = v; try { localStorage.setItem(store + this.kit.id, JSON.stringify(s)); } catch {} }
  reset() { groups(this.kit).forEach(([, o], i) => Object.assign(o, this.base[i])); this.save(); this.render(); }
  text() { return this.kit.name + '\n' + groups(this.kit).map(([n, o]) => n + '：' + Object.entries(pick(o)).map(([k, v]) => (NAMES[k] || k) + ' ' + v).join('，')).join('\n'); }
  render() {
    this.box.textContent = '';
    groups(this.kit).forEach(([n, o], i) => {
      const d = document.createElement('details'); d.open = false; const s = document.createElement('summary'); s.textContent = n; d.append(s);
      for (const k in pick(o)) {
        const l = document.createElement('label'), t = document.createElement('span'), v = document.createElement('input'), id = 'n' + i + k;
        t.textContent = NAMES[k] || k; v.type = 'number'; v.id = id; l.htmlFor = id; v.value = o[k]; v.step = o[k] < 10 && !Number.isInteger(o[k]) || /秒|比例|倍/.test(NAMES[k] || '') ? 0.05 : o[k] >= 100 ? 25 : 1; v.min = 0;
        const paint = () => l.classList.toggle('on', o[k] !== this.base[i][k]);
        v.oninput = () => { const x = parseFloat(v.value); if (isFinite(x) && x >= 0) { o[k] = x; paint(); this.save(); } }; v.onblur = () => { v.value = o[k]; };
        paint(); l.append(t, v); d.append(l);
      }
      this.box.append(d);
    });
  }
}
