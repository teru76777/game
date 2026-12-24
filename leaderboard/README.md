# 闖關排行榜

街頭快打篇「闖關模式」的共用排行榜，使用 Cloudflare Workers 與 D1。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/teru76777/game/tree/main/leaderboard)

目前使用 https://night-circuit-leaderboard.teru76777.workers.dev 。重新部署到別的網址時，更新 `fight/index.html` 與 `fight/arcade.html` 的 `rankApi`。網址留空時，遊戲只記錄在玩家自己的裝置。

- `GET /scores`：前 10 名
- `POST /scores`：新增紀錄，或用同一組 `id` 與 `key` 改名字

刪除不當紀錄：在 D1 主控台執行 `DELETE FROM scores WHERE name = '名字';`

成績由玩家的瀏覽器回報。伺服器會擋掉不可能的分數，但無法完全防止作弊。
