-- 拍賣：只有神話與隱藏卡。10 天，出價時先凍結點數（帳本先扣），被超過就退回。
-- 最後 10 分鐘有人出價就延長 10 分鐘。有人出價之後賣家不能下架；沒人出價，卡回到賣家手上。
CREATE TABLE auctions (
  id TEXT PRIMARY KEY, ckey TEXT NOT NULL, sid TEXT NOT NULL, card TEXT NOT NULL,
  start_price INTEGER NOT NULL, top_bid INTEGER NOT NULL DEFAULT 0, top_ckey TEXT, top_sid TEXT,
  bids INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', closed_at INTEGER
);
CREATE INDEX auctions_open ON auctions (status, ends_at);
CREATE INDEX auctions_by_owner ON auctions (ckey, sid, status);
CREATE INDEX auctions_by_top ON auctions (top_ckey, top_sid, status);

CREATE TABLE bids (
  id TEXT PRIMARY KEY, auction_id TEXT NOT NULL, ckey TEXT NOT NULL, sid TEXT NOT NULL,
  amount INTEGER NOT NULL, at INTEGER NOT NULL
);
CREATE INDEX bids_by_auction ON bids (auction_id, amount);
