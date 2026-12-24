-- 地下城流派數據(網站 3.35.0):每位學生每一期一列,存自己的 stats.by[期別]。
-- 對外只給全校合計(src/arcade-stats.js),不給任何一列。
CREATE TABLE arcade_stats (
  ckey TEXT NOT NULL, sid TEXT NOT NULL, ep TEXT NOT NULL,
  data TEXT NOT NULL DEFAULT '{}',
  at INTEGER NOT NULL,
  PRIMARY KEY (ckey, sid, ep)
);
CREATE INDEX arcade_stats_ep ON arcade_stats (ep);
CREATE INDEX arcade_stats_at ON arcade_stats (at);
