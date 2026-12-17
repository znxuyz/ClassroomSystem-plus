-- 卡牌收藏的資料表。ckey = "Firebase 專案/班級 id"，sid = 學號（學生在班級裡的 id）。

-- 登入帳號 → 班級學號，查過 rosterIndex 之後快取幾個小時
CREATE TABLE ident (
  project TEXT NOT NULL, uid TEXT NOT NULL, class_id TEXT NOT NULL,
  sid TEXT NOT NULL, checked_at INTEGER NOT NULL,
  PRIMARY KEY (project, uid, class_id)
);

-- 學生的顯示名稱（之後市場上要顯示賣家是誰）
CREATE TABLE players (
  ckey TEXT NOT NULL, sid TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL,
  PRIMARY KEY (ckey, sid)
);

-- 帳本：每一次加扣可用積分一筆，流水號每位學生各自從 1 開始。
-- (ckey, sid, seq) 是主鍵：兩個要求同時想寫同一個流水號，只有一個寫得進去，
-- 另一個會重來、看到已經扣掉的點數 —— 同一份點數不會被花兩次。
CREATE TABLE ledger (
  ckey TEXT NOT NULL, sid TEXT NOT NULL, seq INTEGER NOT NULL,
  delta INTEGER NOT NULL, reason TEXT NOT NULL, ref TEXT, at INTEGER NOT NULL,
  PRIMARY KEY (ckey, sid, seq)
);

-- 手上的卡。locked = 上架中（交換、販售、拍賣）鎖住的張數
CREATE TABLE owned (
  ckey TEXT NOT NULL, sid TEXT NOT NULL, card TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0, first_at INTEGER NOT NULL,
  PRIMARY KEY (ckey, sid, card)
);

-- 保底計數，每人每包各自算
CREATE TABLE pity (
  ckey TEXT NOT NULL, sid TEXT NOT NULL, pack TEXT NOT NULL,
  c10 INTEGER NOT NULL DEFAULT 0, c50 INTEGER NOT NULL DEFAULT 0, c120 INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ckey, sid, pack)
);

-- 抽卡紀錄（老師查詢、撤銷用）
CREATE TABLE pulls (
  id TEXT PRIMARY KEY, ckey TEXT NOT NULL, sid TEXT NOT NULL, pack TEXT NOT NULL,
  cards TEXT NOT NULL, cost INTEGER NOT NULL, seq INTEGER NOT NULL, at INTEGER NOT NULL
);
CREATE INDEX pulls_by_class ON pulls (ckey, at);
