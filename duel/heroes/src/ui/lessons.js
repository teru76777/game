// The move list and the combos, in one place: the book, the practice list, the demonstration and tests/lessons.test.mjs all read this.
// act: names from ai/hands.js. pad: the buttons on a touch screen.
export const MOVES = [
  { name: '踏步肘擊', act: '236P', key: '↓↘→ D', pad: '招式', note: '往前突進，遠一點也打得到' },
  { name: '升龍肘', act: '623P', key: '→↓↘ D', pad: '前下＋招式', note: '打跳過來的人，起手打不到' },
  { name: '三連', act: '214P', key: '↓↙← D　D　D', pad: '後＋招式　拳　拳', note: '中間改按 F（腳）是挑空踢' },
  { name: '躍起下劈', act: '214K', key: '↓↙← F', pad: '後下＋招式', note: '對手要站著防，蹲著防不住' },
  { name: '騰空三連踢', act: '236K', key: '↓↘→ F', pad: '前＋招式', note: '一路踢上天，踢完還在空中' },
  { name: '跪步推掌', act: '22P', key: '↓放↓ D', pad: '下＋招式', note: '把人推上天，再按 ↑（招式）追上去' },
  { name: '俯衝踢', act: 'dive', key: '空中 ↓＋F', pad: '空中按 招式', note: '把浮空的人砸到地上，還能再接' },
  { name: 'Q 氣波', act: 'Q', key: 'Q　再按 Q', pad: 'Q　再按 Q', note: '1 格。打中有標記，再按一次追過去踢' },
  { name: 'W 位移', act: 'W', key: '方向＋W', pad: '方向＋W', note: '1 格。穿過對手，帶護盾和吸血' },
  { name: 'E 拍地', act: 'E', key: 'E　按住蓄力', pad: 'E　按住蓄力', note: '1 格。蓄滿範圍最大，會把人震飛。空中按是往下砸' },
  { name: 'R 踢飛', act: 'R', key: 'R', pad: 'R', note: '2 格。防不住，踢到牆會彈回來' },
  { name: '必殺・眼盲心不盲', act: 'A', key: '↓↘→↓↘→ D 或 F', pad: '必殺', note: '2.5 格' },
  { name: '究極・絕境老李', act: 'B', key: '↓↘→↓↙← D 或 F', pad: '究極', note: '5 格' },
];
// The book: only what has to be looked up. [name, keys, buttons]; one box per part.
export const BASICS = [
  ['跑步', ['前', '前'], ['前', '前']], ['後跳', ['後', '後'], ['後', '後']], ['大跳', ['↓', '↑'], ['下', '上']],
  ['防禦', ['按住後'], ['往後推']], ['防掃腿', ['按住後', '↓'], ['往後下推']], ['拳', ['D'], ['拳']], ['腳', ['F'], ['腳']],
  ['翻滾', ['D＋F'], ['閃']], ['被打時脫身', ['D＋F'], ['閃'], '2 格'], ['推倒', ['貼近', '前＋D'], ['貼近', '前＋拳']], ['過肩摔', ['貼近', '後＋D'], ['貼近', '後＋拳']], ['拆摔', ['D'], ['拳']],
];
export const BOOK = [
  ['踏步肘擊', ['↓↘→', 'D'], ['招式']], ['升龍肘', ['→↓↘', 'D'], ['前下＋招式']], ['三連', ['↓↙←', 'D', 'D', 'D'], ['後＋招式', '拳', '拳']], ['躍起下劈', ['↓↙←', 'F'], ['後下＋招式']],
  ['騰空三連踢', ['↓↘→', 'F'], ['前＋招式']], ['跪步推掌', ['↓', '放', '↓', 'D'], ['下＋招式']], ['追上去', ['推掌後 ↑'], ['招式']], ['俯衝踢', ['空中', '↓＋F'], ['空中', '招式']],
  ['氣波、追擊', ['Q', 'Q'], ['Q', 'Q'], '1 格'], ['位移', ['方向＋W'], ['方向＋W'], '1 格'], ['拍地', ['E 可按住'], ['E 可按住'], '1 格'], ['踢飛', ['R'], ['R'], '2 格'],
  ['必殺', ['↓↘→', '↓↘→', 'D'], ['必殺'], '2.5 格'], ['究極', ['↓↘→', '↓↙←', 'D'], ['究極'], '5 格'],
];
// steps: [move, ticks to wait after the last hit when it is demonstrated]
export const COMBOS = [
  { name: '推掌浮空', rank: '初', cost: 0, hits: 8, key: ['↓放↓ D', '↑', 'D', 'F', 'D', 'F', '↓F', 'F', '→↓↘ D'], pad: ['下＋招式', '招式', '拳', '腳', '拳', '腳', '招式', '腳', '前下＋招式'], steps: ['22P', 'u', 'D', 'F', 'D', 'F', 'v', 'F', '623P'], gap: 170, note: '最好學。推上天以後追上去，拳腳交替打' },
  { name: '推掌砸地', rank: '初', cost: 1, hits: 6, key: ['↓放↓ D', '↑', 'D', 'F', 'D', 'F', 'E'], pad: ['下＋招式', '招式', '拳', '腳', '拳', '腳', 'E'], steps: ['22P', 'u', 'D', 'F', 'D', 'F', 'E'], gap: 170, note: '最後用 E 把人從空中砸到地上' },
  { name: '三連接究極', rank: '初', cost: 5, hits: 26, key: ['↓↙← D', 'D', '↓↘→↓↙← F'], pad: ['後＋招式', '拳', '究極'], steps: ['214P', 'D', 'B'], gap: 180, note: '三連打兩下就接，時間最寬' },
  { name: '地面七下', rank: '中', cost: 0, hits: 7, key: ['D', 'F', '↓↙← D', 'D', 'D', 'F', '→↓↘ D'], pad: ['拳', '腳', '後＋招式', '拳', '拳', '腳', '前下＋招式'], steps: ['D', 'F', '214P', 'D', 'D', 'F', '623P'], gap: 130, note: '全部站在地上打' },
  { name: '拳腳起手', rank: '中', cost: 1, hits: 9, key: ['D', 'F', '↓放↓ D', '↑', 'D', 'F', 'D', 'F', 'E', 'F'], pad: ['拳', '腳', '下＋招式', '招式', '拳', '腳', '拳', '腳', 'E', '腳'], steps: ['D', 'F', '22P', 'u', 'D', 'F', 'D', 'F', 'E', 'F'], gap: 130, note: '砸下來以後先按腳沒關係，落地會自動踢' },
  { name: '肘擊遠起手', rank: '中', cost: 0, hits: 10, key: ['↓↘→ D', 'F', '↓放↓ D', '↑', 'D', 'F', 'D', 'F', '↓F', 'F', '→↓↘ D'], pad: ['招式', '腳', '下＋招式', '招式', '拳', '腳', '拳', '腳', '招式', '腳', '前下＋招式'], steps: ['236P', 'F', '22P', 'u', 'D', 'F', 'D', 'F', 'v', 'F', '623P'], gap: 300, note: '站遠也能起手。不花能量裡最長的一套' },
  { name: '蓄滿 E 追擊', rank: '中', cost: 1, hits: 6, key: ['按住 E 到滿', '↑', 'D', 'F', 'D', 'F', '↓F'], pad: ['按住 E 到滿', '招式', '拳', '腳', '拳', '腳', '招式'], steps: ['E+', 'u', 'D', 'F', 'D', 'F', 'v'], gap: 300, note: '震飛以後追上去打' },
  { name: '大跳俯衝起手', rank: '中', cost: 1, hits: 7, key: ['↓↑＋→，落下時 ↓F', '↓放↓ D', '↑', 'D', 'F', 'D', 'F', 'E'], pad: ['下再上，落下時 招式', '下＋招式', '招式', '拳', '腳', '拳', '腳', 'E'], steps: ['jump', '22P', 'u', 'D', 'F', 'D', 'F', 'E'], gap: 420, note: '很遠也打得到，還能跳過氣波。要站著防' },
  { name: '踢飛追擊', rank: '初', cost: 3, hits: 5, key: ['↓↘→ D', 'F', 'R', 'Q', 'Q'], pad: ['招式', '腳', 'R', 'Q', 'Q'], steps: ['236P', 'F', 'R', 'Q', 'Q'], gap: 300, note: '踢飛以後用氣波追過去，時間很寬' },
  { name: '必殺接必殺', rank: '高', cost: 5, hits: 22, key: ['↓↘→↓↘→ F', '↓↘→↓↘→ F'], pad: ['必殺', '必殺'], steps: ['A', 'A'], gap: 200, note: '踢飛後約 0.5 秒內開始搓，靠牆約 0.7 秒' },
  { name: '俯衝接究極', rank: '高', cost: 5, hits: 25, key: ['↓↑＋→，落下時 ↓F', '↓↘→↓↙← F'], pad: ['下再上，落下時 招式', '究極'], steps: ['jump', 'B'], gap: 420, note: '俯衝打中，落地前就可以開始搓' },
  { name: '最痛的一套', rank: '高', cost: 5, hits: 28, key: ['按住 E 到滿', '↓↙← F', '↓↘→ D', 'F', '↓↘→↓↙← F'], pad: ['按住 E 到滿', '後下＋招式', '招式', '腳', '究極'], steps: ['E+', '214K', '236P', 'F', 'B'], gap: 220, note: '血量的 43%。能量要滿 5 格才開始，最後一步要在踢中後 0.2 秒內搓' },
];
// Which blow in the rules answers to a step, so practice can tick it off. `air`: the same key pressed off the ground.
const WANT = { D: ['D', 'cD', 'jD', '214P2', '214P3'], F: ['F', 'cF', 'jF', '214X'], v: ['V'], E: ['E', 'E3', 'jE'], 'E+': ['E3'], Q: ['Q', 'Q2'], R: ['R'], A: ['A2'], B: ['B2'], jump: ['V'], '236K': ['236K3'] };
export const wants = act => WANT[act] || [act];
