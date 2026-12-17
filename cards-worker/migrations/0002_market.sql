-- 卡牌商店：販售、交換，以及所有成交紀錄（老師查詢、撤銷用）

ALTER TABLE players ADD COLUMN class_name TEXT NOT NULL DEFAULT '';

-- 販售：一位學生最多 3 筆上架中，7 天沒賣掉自動下架
CREATE TABLE sales (
  id TEXT PRIMARY KEY, ckey TEXT NOT NULL, sid TEXT NOT NULL, card TEXT NOT NULL, price INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, closed_at INTEGER,
  buyer_ckey TEXT, buyer_sid TEXT
);
CREATE INDEX sales_open ON sales (status, created_at);
CREATE INDEX sales_by_owner ON sales (ckey, sid, status);

-- 交換：一位學生最多 1 筆，拿一張卡、想換最多 3 種
CREATE TABLE trades (
  id TEXT PRIMARY KEY, ckey TEXT NOT NULL, sid TEXT NOT NULL, card TEXT NOT NULL, wants TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', created_at INTEGER NOT NULL, closed_at INTEGER,
  taker_ckey TEXT, taker_sid TEXT, gave TEXT
);
CREATE INDEX trades_open ON trades (status, created_at);
CREATE INDEX trades_by_owner ON trades (ckey, sid, status);

-- 成交紀錄：收購、販售、交換都一筆。a = 賣的人／上架的人，b = 買的人／來換的人
CREATE TABLE deals (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, a_ckey TEXT NOT NULL, a_sid TEXT NOT NULL,
  b_ckey TEXT, b_sid TEXT, card TEXT NOT NULL, card2 TEXT, n INTEGER NOT NULL DEFAULT 1,
  price INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX deals_a ON deals (a_ckey, at);
CREATE INDEX deals_b ON deals (b_ckey, at);

-- 一批寫入裡的「檢查」：條件不成立就寫不進去，整批取消。
-- （D1 的一批是同一個交易，一筆失敗全部還原；寫完最後會清掉）
CREATE TABLE asserts (ok INTEGER NOT NULL CHECK (ok = 1));
