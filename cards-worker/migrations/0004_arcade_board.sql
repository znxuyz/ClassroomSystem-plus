-- 地下城全校排行榜(網站 3.16.0):每位學生一列,自己送來的成績。
-- 名字和班級不從學生送來的資料拿:伺服器用 players(名冊查來的)對回去。
CREATE TABLE arcade_board (
  ckey TEXT NOT NULL, sid TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0, clean INTEGER NOT NULL DEFAULT 0, sch TEXT NOT NULL DEFAULT '{}',
  at INTEGER NOT NULL,
  PRIMARY KEY (ckey, sid)
);
