# 英雄格鬥試作場

朋友照片加 MOBA 技能的一對一橫向格鬥。純網頁，不用建置。這個資料夾完全獨立，沒有引用 `fight` 或 `duel` 的程式。

本機玩：在這個資料夾執行 `python3 -m http.server 8000`，開 `http://localhost:8000`。

按鍵：方向鍵移動、跳、蹲；前前跑步、後後後跳；往後按住防禦（站防跳攻擊、蹲防掃腿）；`D` 拳、`F` 腳、`D+F` 翻滾；`Q W E R` 技能；`A` 必殺。
練習場：`G` 距離尺、`H` 判定框、`T` 重新站位、`P` 暫停、暫停時 `.` 前進一格、`N` 數值面板。

## 單位

- 1 單位的長度以地圖總長 2500 為準，角色站高約 281。時間單位是秒，規則每秒固定跑 60 格。
- 「距離」一律從自己身體中心量到對手身體中心。
- 受擊框照每張圖的輪廓量，分頭、身、腳三塊，伸出去的手腳也會被打到。拳腳的距離以對手站著時為準。

## 檔案

| 位置 | 做什麼 |
| --- | --- |
| `src/core/const.js` | 地圖、重力、回合、能量規則 |
| `src/core/sim.js` | 全部規則。不碰畫面也不用亂數，同樣輸入一定得到同樣結果，之後做連線用得到 |
| `src/core/boxes.js` | 判定框的計算 |
| `src/core/moves.js` | 每個角色都有的翻滾、後跳 |
| `src/chars/leesin.js` | 李星組：數值、技能、每招用哪張圖 |
| `src/chars/vayne.js` | 汎組，等數值，目前只有拳腳 |
| `src/chars/tang.js` | 堂堂的身體：什麼情況用哪張圖 |
| `src/chars/tang-frames.js` | 每張圖的位置和判定框，自動產生 |
| `src/ai/cpu.js` | 電腦對手、練習場木人 |
| `src/view/` | 畫面、特效、音效 |
| `src/ui/tuner.js` | 即時改數值的面板，會自動列出角色檔裡的數字 |

## 加一個角色

1. 複製 `src/chars/leesin.js`，改 `id`、`name`、`stats`、`normals`、`moves`、`data`。
2. 在 `skills` 寫 Q W E R 和必殺 A。每招有 `cost`（耗幾格）、`ready`（能不能放）、`start`、`tick`（每格做什麼，結束時呼叫 `sim.end(f)`）。飛行物放在 `shots`。
3. 換身體：做一份像 `tang.js` 的檔案，`model` 指過去。
4. 在 `src/main.js` 的對手清單加上它。

## 檢查

- `node tests/leesin.test.mjs`：逐項核對距離、速度、前後搖、耗能和接技。
- `node tests/cpu.mjs`：電腦自己對打，看回合長度、每招用幾次、傷害占比。
