-- =====================================================================
--  YiQiXue 一起学 — Thiết kế cơ sở dữ liệu (PostgreSQL / Supabase)
--  Bao phủ toàn bộ chức năng của web: tài khoản, tiến độ, xếp hạng & giải đấu,
--  bạn bè, nhắn tin & quà, bảng tin, bình luận, phòng chơi online, đặc quyền VIP,
--  giới hạn lượt chơi, hộp thư & phiếu điều chỉnh của chủ, góp ý, báo lỗi,
--  nội dung do chủ biên tập, khảo sát chào mừng, cài đặt ứng dụng.
--
--  Dựng lại từ cách code (js/cloud.js, rooms.js, noidung.js, suatructiep.js,
--  profile.js, inbox.js…) gọi Supabase: tên bảng, cột, tham số RPC giữ đúng như
--  code dùng để web chạy được ngay. Chạy MỘT LẦN trong Supabase > SQL Editor
--  trên project MỚI (project đang chạy của web chính đã có bảng).
--
--  Nguyên tắc:
--   * Mọi bảng gắn với auth.users (Supabase Auth) qua user_id uuid.
--   * Tiến độ học chi tiết (XP, chuỗi ngày, sổ từ, SRS, đồ đã mua, vàng…) lưu
--     nguyên khối JSON trong progress.data (Core.exportData()) — web đồng bộ cả
--     khối, không tách bảng.
--   * leaderboard là "hồ sơ công khai" của mỗi người (biệt danh, XP tuần, giải
--     đấu, linh vật…) để người khác đọc được.
--   * Bật RLS cho mọi bảng; thao tác nhạy cảm đi qua hàm SECURITY DEFINER.
--   * "Chủ ứng dụng" = người có perks.role = 'owner'.
-- =====================================================================

create extension if not exists pgcrypto;   -- băm mật khẩu phòng chơi

-- ---------------------------------------------------------------------
-- 0. Kiểu liệt kê
-- ---------------------------------------------------------------------
do $$ begin
  create type friend_status as enum ('pending', 'accepted');
exception when duplicate_object then null; end $$;
do $$ begin
  create type room_status as enum ('lobby', 'playing', 'finished', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type perk_role as enum ('owner', 'vip', 'vip2');
exception when duplicate_object then null; end $$;

-- Hàm tiện ích: tự cập nhật updated_at
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- =====================================================================
-- 1. TÀI KHOẢN & TIẾN ĐỘ
--    auth.users (Supabase quản lý): email, mật khẩu, raw_user_meta_data
--    = { nick, birth } (biệt danh lúc đăng ký, ngày sinh YYYY-MM-DD).
-- =====================================================================

-- 1.1 Tiến độ học: một dòng / người, nguyên khối JSON
create table if not exists progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,       -- Core.exportData(): xp, streak, wk, srs, words, shop, ui, coins…
  updated_at timestamptz not null default now()
);

-- 1.2 Hồ sơ công khai + bảng xếp hạng + giải đấu tuần
create table if not exists leaderboard (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  nick            text not null check (char_length(nick) between 2 and 16),
  bio             varchar(80),                          -- lời giới thiệu (supabase-hoso)
  mascot          text,                                 -- linh vật đang dùng
  look            text,                                 -- trang phục / khung avatar
  coins           integer not null default 0,           -- số vàng hiển thị (supabase-vang)
  quan            jsonb,                                -- trạng thái "Quán" (supabase-quan)
  route           text,                                 -- tóm tắt lộ trình đang học (supabase-lotrinh)
  -- điểm & giải đấu
  week            text,                                 -- tuần hiện tại, vd "2026-W49"
  week_xp         integer not null default 0,
  total_xp        integer not null default 0,
  streak          integer not null default 0,
  last_day        text,                                 -- ngày học gần nhất "YYYY-MM-DD"
  league          smallint not null default 0 check (league between 0 and 11),
  last_week       text,                                 -- tuần trước (để chốt lên/xuống hạng)
  last_xp         integer not null default 0,
  last_league     smallint not null default 0,
  -- quyền riêng tư
  feed_name       boolean not null default false,       -- hiện tên ở bảng tin hoạt động
  rank_hide       boolean not null default false,       -- ẩn tên ở bảng xếp hạng (bạn bè vẫn thấy)
  nick_changed_at timestamptz,                          -- đổi biệt danh tối đa 1 lần / 30 ngày
  updated_at      timestamptz not null default now()
);
-- Biệt danh không trùng (không phân biệt hoa thường). Tên index được code nhận diện.
create unique index if not exists leaderboard_nick_uniq on leaderboard (lower(nick));
create index if not exists leaderboard_week_idx   on leaderboard (week, week_xp desc);
create index if not exists leaderboard_league_idx on leaderboard (league, week);
create index if not exists leaderboard_total_idx  on leaderboard (total_xp desc);
create index if not exists leaderboard_upd_idx    on leaderboard (updated_at desc);

-- Đổi biệt danh: chặn nếu chưa đủ 30 ngày (trừ chủ). Lỗi "doi_ten_qua_som:dd/mm/yyyy" được code dịch ra tiếng Việt.
create or replace function leaderboard_nick_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.nick is distinct from old.nick then
    if old.nick_changed_at is not null and old.nick_changed_at > now() - interval '30 days' and not is_owner() then
      raise exception 'doi_ten_qua_som:%', to_char(old.nick_changed_at + interval '30 days', 'DD/MM/YYYY');
    end if;
    new.nick_changed_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

-- 1.3 Khảo sát chào mừng (supabase-chao-mung): câu trả lời lúc mới vào
create table if not exists onboarding (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,       -- mục tiêu, trình độ, thời gian học/ngày…
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- 2. ĐẶC QUYỀN, VIP, LƯỢT CHƠI
-- =====================================================================

-- 2.1 Đặc quyền: owner = chủ ứng dụng; vip / vip2 = gói Hành Giả / Đại Thánh
create table if not exists perks (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       perk_role not null,
  expires_at timestamptz,                               -- null = vĩnh viễn
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create or replace function is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perks where user_id = auth.uid() and role = 'owner');
$$;
create or replace function my_role() returns perk_role language sql stable security definer set search_path = public as $$
  select role from perks where user_id = auth.uid() and (expires_at is null or expires_at > now());
$$;

-- 2.2 Yêu cầu mua VIP: học viên báo đã chuyển khoản, chủ duyệt
create table if not exists vip_requests (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text,
  plan       text not null,                             -- 'vip' | 'vip2' | tên gói
  amount     integer not null default 0,                -- số tiền (VND)
  days       integer not null default 30,
  status     text not null default 'new' check (status in ('new', 'done', 'rejected')),
  created_at timestamptz not null default now()
);
create index if not exists vip_requests_status_idx on vip_requests (status, created_at desc);

-- 2.3 Giới hạn lượt chơi minigame mỗi ngày (supabase-gioihan)
create table if not exists play_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null default current_date,
  used    integer not null default 0,
  primary key (user_id, day)
);
-- Lượt chơi cộng thêm (chủ tặng), dùng dần khi hết lượt miễn phí trong ngày
create table if not exists play_credits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credits integer not null default 0 check (credits >= 0)
);

-- =====================================================================
-- 3. QUÀ, HỘP THƯ, PHIẾU ĐIỀU CHỈNH CỦA CHỦ
-- =====================================================================

-- 3.1 Quà chủ tặng từng người (owner_give / owner_give_id → claim_gifts)
create table if not exists owner_gifts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  gold       integer not null default 0,
  plays      integer not null default 0,
  vip_days   integer not null default 0,
  vip_role   perk_role not null default 'vip',
  note       text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index if not exists owner_gifts_pending_idx on owner_gifts (user_id) where claimed_at is null;

-- 3.2 Hộp thư từ chủ (supabase-hom-thu): gửi 1 người hoặc tất cả (user_id null)
create table if not exists mailbox (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users(id) on delete cascade,   -- null = gửi mọi người
  kind       text not null default 'mail',              -- mail | perk | week | daily…
  title      text not null,
  body       text,
  gold       integer not null default 0,                -- vàng kèm thư (bấm nhận)
  note       text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mailbox_user_idx on mailbox (user_id, created_at desc);
create table if not exists mail_claims (
  mail_id    bigint not null references mailbox(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (mail_id, user_id)
);

-- 3.3 Phiếu điều chỉnh (supabase-thu-hoi): chủ thu hồi / cộng vàng, XP; máy người dùng áp vào tiến độ rồi xác nhận
create table if not exists adjustments (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  gold       integer not null default 0,                -- âm = thu hồi
  xp         integer not null default 0,
  note       text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  acked_at   timestamptz
);
create index if not exists adjustments_pending_idx on adjustments (user_id) where acked_at is null;

-- 3.4 Chủ chỉnh "Quán" của người chơi (owner_quan_set → quan_edit_claim)
create table if not exists quan_edits (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  lv         integer,
  gold       integer,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);

-- =====================================================================
-- 4. BẠN BÈ, NHẮN TIN, QUÀ BẠN BÈ
-- =====================================================================
create table if not exists friends (
  id         bigint generated always as identity primary key,
  from_id    uuid not null references auth.users(id) on delete cascade,   -- người gửi lời mời
  to_id      uuid not null references auth.users(id) on delete cascade,
  status     friend_status not null default 'pending',
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
-- Mỗi cặp chỉ một dòng, bất kể ai mời ai
create unique index if not exists friends_pair_uniq on friends (least(from_id, to_id), greatest(from_id, to_id));
create index if not exists friends_to_idx on friends (to_id, status);

create table if not exists messages (
  id         bigint generated always as identity primary key,
  from_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_id      uuid not null references auth.users(id) on delete cascade,
  kind       text not null default 'text' check (char_length(kind) <= 20),   -- text | gift | invite | fruit | nudge…
  body       varchar(500),                              -- nội dung / mã phòng (invite) / số vàng (gift)
  read       boolean not null default false,
  claimed    boolean not null default false,            -- quà đã nhận
  created_at timestamptz not null default now()
);
create index if not exists messages_inbox_idx  on messages (to_id, read, created_at desc);
create index if not exists messages_thread_idx on messages (from_id, to_id, created_at desc);

create or replace function is_friend(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from friends where status = 'accepted'
                 and ((from_id = a and to_id = b) or (from_id = b and to_id = a)));
$$;

-- =====================================================================
-- 5. BẢNG TIN, LƯỢT THÍCH, BÌNH LUẬN, NHẬT KÝ HOẠT ĐỘNG
-- =====================================================================
create table if not exists posts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text not null,
  kind       text not null default 'text',              -- text | achievement | streak | level…
  body       varchar(300),
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists posts_time_idx on posts (created_at desc);
create index if not exists posts_user_idx on posts (user_id, created_at desc);

create table if not exists post_likes (
  post_id    bigint not null references posts(id) on delete cascade,
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists post_comments (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references posts(id) on delete cascade,
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text not null,
  body       varchar(200) not null,
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on post_comments (post_id, created_at);

-- Nhật ký hoạt động (supabase-hoat-dong / bang-tin): "X vừa học xong 1 bài"
create table if not exists activity_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null default 'lesson',            -- lesson | game | streak | level…
  created_at timestamptz not null default now()
);
create index if not exists activity_time_idx on activity_log (created_at desc);
create index if not exists activity_user_idx on activity_log (user_id, created_at desc);

-- =====================================================================
-- 6. PHÒNG CHƠI ONLINE (supabase-phong, supabase-kick)
-- =====================================================================
create table if not exists rooms (
  id          text primary key check (id ~ '^[A-Z0-9]{4,8}$'),   -- mã phòng, vd K7P2XQ
  host_id     uuid not null references auth.users(id) on delete cascade,
  host_nick   text,
  game        text not null,                            -- bingo | thuyen | xepkhoi | latbai…
  config      jsonb not null default '{}'::jsonb,       -- cấp độ, số câu, thời gian…
  max_players smallint not null default 20 check (max_players between 1 and 20),
  pass_hash   text,                                     -- crypt(mật khẩu); null = phòng mở
  has_pass    boolean generated always as (pass_hash is not null) stored,
  status      room_status not null default 'lobby',
  state       jsonb not null default '{}'::jsonb,       -- trạng thái ván chơi (seed, round, câu hỏi…)
  version     integer not null default 0,               -- khoá lạc quan cho room_cas
  n_players   smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists rooms_lobby_idx on rooms (status, updated_at desc);

create table if not exists room_players (
  room_id   text not null references rooms(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  nick      text,
  data      jsonb not null default '{}'::jsonb,         -- điểm, câu đã trả lời, còn sống…
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- =====================================================================
-- 7. GÓP Ý, BÁO LỖI
-- =====================================================================
create table if not exists ideas (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text,
  title      text not null,
  body       text,
  status     text not null default 'xem' check (status in ('xem', 'dang-lam', 'xong', 'tu-choi')),
  created_at timestamptz not null default now()
);
create table if not exists idea_votes (
  idea_id bigint not null references ideas(id) on delete cascade,
  user_id uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (idea_id, user_id)
);
create table if not exists idea_comments (
  id         bigint generated always as identity primary key,
  idea_id    bigint not null references ideas(id) on delete cascade,
  parent_id  bigint references idea_comments(id) on delete cascade,   -- trả lời bình luận
  user_id    uuid   not null default auth.uid() references auth.users(id) on delete cascade,
  nick       text,
  body       text not null,
  team       boolean not null default false,            -- trả lời của đội ngũ
  created_at timestamptz not null default now()
);

create table if not exists bug_reports (
  id         bigint generated always as identity primary key,
  user_id    uuid default auth.uid() references auth.users(id) on delete set null,
  nick       text,
  place      text,                                      -- màn hình đang mở
  body       varchar(1000) not null,
  ua         varchar(300),
  screen     text,
  url        varchar(300),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 8. NỘI DUNG DO CHỦ BIÊN TẬP & CÀI ĐẶT (supabase-noidung, supabase-chu, supabase-bots)
-- =====================================================================
-- Nội dung bổ sung chung: kind = 'fix' (sửa chữ trực tiếp: key = chữ gốc, data = {to}),
-- và các loại khác (câu, thành ngữ, chủ đề…) do trang Nội dung quản lý
create table if not exists site_content (
  id         bigint generated always as identity primary key,
  kind       text not null,
  key        text,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists site_content_kind_idx on site_content (kind, key);

-- Câu bổ sung cho Gõ câu
create table if not exists extra_sents (
  id         bigint generated always as identity primary key,
  topic      text,
  zh         text not null,
  vi         text not null,
  created_at timestamptz not null default now()
);

-- Cài đặt toàn ứng dụng (key 'bots' = cấu hình bot bảng xếp hạng, 'play_limit' = lượt miễn phí/ngày…)
create table if not exists app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into app_settings (key, value) values ('play_limit', '{"free": 5, "vip": null}') on conflict do nothing;

-- ---------------------------------------------------------------------
-- Trigger
-- ---------------------------------------------------------------------
drop trigger if exists progress_touch on progress;
create trigger progress_touch before update on progress for each row execute function touch_updated_at();
drop trigger if exists leaderboard_guard on leaderboard;
create trigger leaderboard_guard before insert or update on leaderboard for each row execute function leaderboard_nick_guard();
drop trigger if exists onboarding_touch on onboarding;
create trigger onboarding_touch before update on onboarding for each row execute function touch_updated_at();
drop trigger if exists rooms_touch on rooms;
create trigger rooms_touch before update on rooms for each row execute function touch_updated_at();

-- =====================================================================
-- 9. PHÂN QUYỀN (Row Level Security)
-- =====================================================================
alter table progress      enable row level security;
alter table leaderboard   enable row level security;
alter table onboarding    enable row level security;
alter table perks         enable row level security;
alter table vip_requests  enable row level security;
alter table play_usage    enable row level security;
alter table play_credits  enable row level security;
alter table owner_gifts   enable row level security;
alter table mailbox       enable row level security;
alter table mail_claims   enable row level security;
alter table adjustments   enable row level security;
alter table quan_edits    enable row level security;
alter table friends       enable row level security;
alter table messages      enable row level security;
alter table posts         enable row level security;
alter table post_likes    enable row level security;
alter table post_comments enable row level security;
alter table activity_log  enable row level security;
alter table rooms         enable row level security;
alter table room_players  enable row level security;
alter table ideas         enable row level security;
alter table idea_votes    enable row level security;
alter table idea_comments enable row level security;
alter table bug_reports   enable row level security;
alter table site_content  enable row level security;
alter table extra_sents   enable row level security;
alter table app_settings  enable row level security;

-- Tiến độ: chỉ chủ tài khoản
create policy progress_own on progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Hồ sơ công khai: ai đăng nhập cũng đọc; chỉ tự ghi dòng của mình; chủ sửa được mọi dòng
create policy lb_read  on leaderboard for select using (auth.role() = 'authenticated');
create policy lb_write on leaderboard for insert with check (user_id = auth.uid());
create policy lb_upd   on leaderboard for update using (user_id = auth.uid() or is_owner());

create policy onb_own  on onboarding for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy perks_read on perks for select using (user_id = auth.uid() or is_owner());

create policy vipreq_ins   on vip_requests for insert with check (user_id = auth.uid());
create policy vipreq_read  on vip_requests for select using (user_id = auth.uid() or is_owner());
create policy vipreq_owner on vip_requests for update using (is_owner());

create policy play_usage_read   on play_usage   for select using (user_id = auth.uid());
create policy play_credits_read on play_credits for select using (user_id = auth.uid());
create policy gifts_read        on owner_gifts  for select using (user_id = auth.uid() or is_owner());
create policy mail_read         on mailbox      for select using (user_id is null or user_id = auth.uid() or is_owner());
create policy mail_owner        on mailbox      for all    using (is_owner()) with check (is_owner());
create policy mailc_read        on mail_claims  for select using (user_id = auth.uid());
create policy adj_read          on adjustments  for select using (user_id = auth.uid() or is_owner());
create policy quan_read         on quan_edits   for select using (user_id = auth.uid() or is_owner());

-- Bạn bè: hai người trong cặp mới thấy / sửa / xoá
create policy fr_read on friends for select using (auth.uid() in (from_id, to_id));
create policy fr_ins  on friends for insert with check (from_id = auth.uid() and status = 'pending');
create policy fr_upd  on friends for update using (to_id = auth.uid());               -- người nhận chấp nhận
create policy fr_del  on friends for delete using (auth.uid() in (from_id, to_id));

-- Tin nhắn: chỉ người gửi / người nhận; chỉ gửi cho bạn bè (lời mời phòng thì ai cũng được)
create policy msg_read on messages for select using (auth.uid() in (from_id, to_id));
create policy msg_ins  on messages for insert with check (from_id = auth.uid() and (kind = 'invite' or is_friend(from_id, to_id)));
create policy msg_upd  on messages for update using (to_id = auth.uid());             -- đánh dấu đã đọc / đã nhận quà

-- Bảng tin: ai đăng nhập cũng đọc; tự đăng / xoá bài mình (chủ xoá được mọi bài)
create policy posts_read on posts for select using (auth.role() = 'authenticated');
create policy posts_ins  on posts for insert with check (user_id = auth.uid());
create policy posts_del  on posts for delete using (user_id = auth.uid() or is_owner());
create policy likes_read on post_likes for select using (auth.role() = 'authenticated');
create policy likes_ins  on post_likes for insert with check (user_id = auth.uid());
create policy likes_del  on post_likes for delete using (user_id = auth.uid());
create policy cmt_read   on post_comments for select using (auth.role() = 'authenticated');
create policy cmt_ins    on post_comments for insert with check (user_id = auth.uid());
create policy cmt_del    on post_comments for delete using (user_id = auth.uid() or is_owner());
create policy act_read   on activity_log  for select using (user_id = auth.uid() or is_owner());   -- người khác đọc qua RPC (đã lọc quyền riêng tư)

-- Phòng chơi: ai đăng nhập cũng xem sảnh; mọi thay đổi đi qua RPC
create policy rooms_read on rooms        for select using (auth.role() = 'authenticated');
create policy rp_read    on room_players for select using (auth.role() = 'authenticated');

-- Góp ý: ai cũng đọc; tự viết; chủ đổi trạng thái / xoá
create policy ideas_read on ideas for select using (true);
create policy ideas_ins  on ideas for insert with check (user_id = auth.uid());
create policy ideas_upd  on ideas for update using (is_owner());
create policy ideas_del  on ideas for delete using (user_id = auth.uid() or is_owner());
create policy iv_read    on idea_votes for select using (true);
create policy iv_ins     on idea_votes for insert with check (user_id = auth.uid());
create policy iv_del     on idea_votes for delete using (user_id = auth.uid());
create policy ic_read    on idea_comments for select using (true);
create policy ic_ins     on idea_comments for insert with check (user_id = auth.uid() and (not team or is_owner()));
create policy ic_del     on idea_comments for delete using (user_id = auth.uid() or is_owner());

-- Báo lỗi: ai cũng gửi được (kể cả chưa đăng nhập); chỉ chủ đọc
create policy bug_ins  on bug_reports for insert with check (true);
create policy bug_read on bug_reports for select using (is_owner());

-- Nội dung & cài đặt: ai cũng đọc (kể cả khách, web đọc bằng anon key); chỉ chủ ghi
create policy sc_read  on site_content for select using (true);
create policy sc_write on site_content for all using (is_owner()) with check (is_owner());
create policy es_read  on extra_sents  for select using (true);
create policy es_write on extra_sents  for all using (is_owner()) with check (is_owner());
create policy as_read  on app_settings for select using (true);
create policy as_write on app_settings for all using (is_owner()) with check (is_owner());

-- =====================================================================
-- 10. HÀM RPC (tên & tham số đúng như web gọi)
-- =====================================================================

-- ---- Biệt danh ----
create or replace function nick_taken(p_nick text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from leaderboard where lower(nick) = lower(trim(p_nick)) and user_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'));
$$;

-- ---- Đặc quyền ----
create or replace function perk_flags(p_ids uuid[]) returns table (user_id uuid, role perk_role)
language sql stable security definer set search_path = public as $$
  select p.user_id, p.role from perks p
  where p.user_id = any(p_ids) and p.role in ('vip', 'vip2') and (p.expires_at is null or p.expires_at > now());
$$;

create or replace function list_perks() returns table (user_id uuid, nick text, role perk_role, expires_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  return query select p.user_id, l.nick, p.role, p.expires_at from perks p left join leaderboard l using (user_id) order by p.created_at desc;
end $$;

create or replace function grant_perk_id(p_user uuid, p_days integer default 30, p_role text default 'vip') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  if p_role = 'none' then delete from perks where user_id = p_user and role <> 'owner'; return; end if;
  insert into perks (user_id, role, expires_at, granted_by)
  values (p_user, p_role::perk_role, case when p_days is null then null else now() + make_interval(days => p_days) end, auth.uid())
  on conflict (user_id) do update set role = excluded.role,
    expires_at = case when p_days is null then null
                      else greatest(coalesce(perks.expires_at, now()), now()) + make_interval(days => p_days) end,
    granted_by = excluded.granted_by;
end $$;

create or replace function grant_perk(p_nick text, p_role text, p_days integer default null) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select user_id into v from leaderboard where lower(nick) = lower(p_nick);
  if v is null then raise exception 'khong_tim_thay_biet_danh'; end if;
  perform grant_perk_id(v, p_days, p_role);
end $$;

-- ---- Lượt chơi minigame ----
create or replace function plays_today() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select used from play_usage where user_id = auth.uid() and day = current_date), 0);
$$;

create or replace function consume_play(p_as_free boolean default false) returns table (ok boolean, used integer)
language plpgsql security definer set search_path = public as $$
declare lim integer; u integer; r perk_role := my_role();
begin
  if auth.uid() is null then raise exception 'chua_dang_nhap'; end if;
  insert into play_usage (user_id, day, used) values (auth.uid(), current_date, 0) on conflict do nothing;
  select pu.used into u from play_usage pu where pu.user_id = auth.uid() and pu.day = current_date for update;
  select (value->>'free')::int into lim from app_settings where key = 'play_limit';
  if r is not null or p_as_free and is_owner() or u < coalesce(lim, 5) then
    update play_usage set used = play_usage.used + 1 where user_id = auth.uid() and day = current_date;
    return query select true, u + 1; return;
  end if;
  update play_credits set credits = credits - 1 where user_id = auth.uid() and credits > 0;   -- hết lượt miễn phí: dùng lượt được tặng
  if found then
    update play_usage set used = play_usage.used + 1 where user_id = auth.uid() and day = current_date;
    return query select true, u + 1; return;
  end if;
  return query select false, u;
end $$;

-- ---- Quà của chủ ----
create or replace function owner_give_id(p_user uuid, p_gold integer default 0, p_plays integer default 0, p_vip_days integer default 0,
                                         p_note text default '', p_vip_role text default 'vip') returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  insert into owner_gifts (user_id, gold, plays, vip_days, vip_role, note, created_by)
  values (p_user, p_gold, p_plays, p_vip_days, p_vip_role::perk_role, p_note, auth.uid()) returning id into v;
  return v;
end $$;

create or replace function owner_give(p_nick text, p_gold integer default 0, p_plays integer default 0, p_vip_days integer default 0,
                                      p_note text default '', p_vip_role text default 'vip') returns bigint
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select user_id into v from leaderboard where lower(nick) = lower(p_nick);
  if v is null then raise exception 'khong_tim_thay_biet_danh'; end if;
  return owner_give_id(v, p_gold, p_plays, p_vip_days, p_note, p_vip_role);
end $$;

-- Người nhận mở web: nhận mọi quà chưa nhận. Lượt chơi + VIP cộng ngay ở máy chủ; vàng trả về để máy cộng vào tiến độ.
create or replace function claim_gifts() returns table (id bigint, gold integer, plays integer, vip_days integer, note text)
language plpgsql security definer set search_path = public as $$
declare g record;
begin
  for g in update owner_gifts set claimed_at = now() where user_id = auth.uid() and claimed_at is null returning * loop
    if g.plays > 0 then
      insert into play_credits (user_id, credits) values (g.user_id, g.plays)
      on conflict (user_id) do update set credits = play_credits.credits + excluded.credits;
    end if;
    if g.vip_days > 0 and coalesce(my_role()::text, '') <> 'owner' then
      insert into perks (user_id, role, expires_at, granted_by) values (g.user_id, g.vip_role, now() + make_interval(days => g.vip_days), g.created_by)
      on conflict (user_id) do update set role = excluded.role,
        expires_at = greatest(coalesce(perks.expires_at, now()), now()) + make_interval(days => g.vip_days);
    end if;
    id := g.id; gold := g.gold; plays := g.plays; vip_days := g.vip_days; note := g.note; return next;
  end loop;
end $$;

-- ---- Hộp thư ----
create or replace function mail_list() returns table (id bigint, kind text, title text, body text, gold integer, note text, created_at timestamptz, claimed boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.kind, m.title, m.body, m.gold, m.note, m.created_at,
         exists (select 1 from mail_claims c where c.mail_id = m.id and c.user_id = auth.uid())
  from mailbox m
  where (m.user_id is null or m.user_id = auth.uid()) and (m.expires_at is null or m.expires_at > now())
  order by m.created_at desc limit 50;
$$;

create or replace function mail_claim(p_id bigint) returns integer
language plpgsql security definer set search_path = public as $$
declare g integer;
begin
  select m.gold into g from mailbox m where m.id = p_id and (m.user_id is null or m.user_id = auth.uid()) and (m.expires_at is null or m.expires_at > now());
  if g is null then raise exception 'thu_khong_ton_tai'; end if;
  insert into mail_claims (mail_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
  if not found then return 0; end if;    -- đã nhận rồi
  return g;
end $$;

-- ---- Phiếu điều chỉnh ----
create or replace function owner_adjust(p_user uuid, p_gold integer default 0, p_xp integer default 0, p_note text default '') returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  insert into adjustments (user_id, gold, xp, note, created_by) values (p_user, p_gold, p_xp, p_note, auth.uid()) returning id into v;
  return v;
end $$;

-- Hạ XP hàng loạt: ai có tổng XP vượt mức thì nhận phiếu trừ phần dư
create or replace function owner_cap_xp(p_cap integer, p_note text default '') returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  insert into adjustments (user_id, xp, note, created_by)
  select user_id, p_cap - total_xp, p_note, auth.uid() from leaderboard where total_xp > p_cap;
  get diagnostics n = row_count;
  update leaderboard set total_xp = p_cap where total_xp > p_cap;
  return n;
end $$;

create or replace function adj_pending() returns table (id bigint, gold integer, xp integer, note text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.id, a.gold, a.xp, a.note, a.created_at from adjustments a where a.user_id = auth.uid() and a.acked_at is null order by a.id;
$$;

create or replace function adj_ack(p_ids bigint[]) returns void
language sql security definer set search_path = public as $$
  update adjustments set acked_at = now() where user_id = auth.uid() and id = any(p_ids) and acked_at is null;
$$;

-- ---- Quán ----
create or replace function owner_quan_set(p_user uuid, p_lv integer default null, p_gold integer default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  insert into quan_edits (user_id, lv, gold, created_by) values (p_user, p_lv, p_gold, auth.uid());
end $$;

create or replace function quan_edit_claim() returns table (id bigint, lv integer, gold integer)
language sql security definer set search_path = public as $$
  update quan_edits q set claimed_at = now() where q.user_id = auth.uid() and q.claimed_at is null returning q.id, q.lv, q.gold;
$$;

-- ---- Quản trị tài khoản ----
create or replace function owner_find_user(p_email text) returns table (user_id uuid, email text, nick text)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  return query select u.id, u.email::text, l.nick from auth.users u left join leaderboard l on l.user_id = u.id where lower(u.email) = lower(p_email);
end $$;

create or replace function owner_list_users() returns table (
  user_id uuid, email text, nick text, birth text, created_at timestamptz, last_sign_in_at timestamptz,
  total_xp integer, week_xp integer, streak integer, last_day text, league smallint, role perk_role, expires_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  return query
    select u.id, u.email::text, l.nick, u.raw_user_meta_data->>'birth', u.created_at, u.last_sign_in_at,
           l.total_xp, l.week_xp, l.streak, l.last_day, l.league, p.role, p.expires_at
    from auth.users u left join leaderboard l on l.user_id = u.id left join perks p on p.user_id = u.id
    order by u.created_at desc;
end $$;

create or replace function owner_set_player(p_nick text, p_week_xp integer, p_total_xp integer, p_league integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  update leaderboard set week_xp = p_week_xp, total_xp = p_total_xp, league = p_league where lower(nick) = lower(p_nick);
  if not found then raise exception 'khong_tim_thay_biet_danh'; end if;
end $$;

create or replace function onboarding_list(p_limit integer default 300) returns table (user_id uuid, nick text, data jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  return query select o.user_id, l.nick, o.data, o.updated_at from onboarding o left join leaderboard l using (user_id) order by o.updated_at desc limit p_limit;
end $$;

create or replace function bug_list(p_limit integer default 100) returns setof bug_reports
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'not_owner'; end if;
  return query select * from bug_reports order by created_at desc limit p_limit;
end $$;

-- ---- Hoạt động / bảng tin ở sảnh ----
create or replace function log_activity(p_kind text default 'lesson') returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  -- chống spam: cùng loại, cách nhau ít nhất 1 phút
  if exists (select 1 from activity_log where user_id = auth.uid() and kind = p_kind and created_at > now() - interval '1 minute') then return; end if;
  insert into activity_log (user_id, kind) values (auth.uid(), left(p_kind, 20));
end $$;

create or replace function feed_log(p_kind text default 'lesson') returns void
language sql security definer set search_path = public as $$ select log_activity(p_kind); $$;

-- Gom theo người + loại trong 24 giờ; người chưa bật feed_name hiện là "Một bạn"
create or replace function recent_activity(p_scope text default 'all', p_limit integer default 30)
returns table (user_id uuid, nick text, kind text, n bigint, at timestamptz, mascot text, look text)
language sql stable security definer set search_path = public as $$
  select a.user_id,
         case when l.feed_name or a.user_id = auth.uid() or is_friend(a.user_id, auth.uid()) then l.nick else null end,
         a.kind, count(*), max(a.created_at), l.mascot, l.look
  from activity_log a join leaderboard l on l.user_id = a.user_id
  where a.created_at > now() - interval '24 hours'
    and (p_scope <> 'friends' or is_friend(a.user_id, auth.uid()) or a.user_id = auth.uid())
  group by a.user_id, l.nick, l.feed_name, a.kind, l.mascot, l.look
  order by max(a.created_at) desc limit p_limit;
$$;

create or replace function feed_recent(p_limit integer default 30)
returns table (user_id uuid, nick text, kind text, n bigint, at timestamptz, mascot text, look text)
language sql stable security definer set search_path = public as $$ select * from recent_activity('all', p_limit); $$;

-- ---- Phòng chơi ----
create or replace function create_room(p_id text, p_game text, p_config jsonb, p_max integer, p_pass text default '', p_nick text default 'Người chơi')
returns setof rooms language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'chua_dang_nhap'; end if;
  insert into rooms (id, host_id, host_nick, game, config, max_players, pass_hash, n_players)
  values (upper(p_id), auth.uid(), p_nick, p_game, coalesce(p_config, '{}'), least(greatest(p_max, 1), 20),
          case when coalesce(p_pass, '') = '' then null else crypt(p_pass, gen_salt('bf')) end, 1);
  insert into room_players (room_id, user_id, nick) values (upper(p_id), auth.uid(), p_nick);
  return query select * from rooms where id = upper(p_id);
end $$;

create or replace function join_room(p_id text, p_pass text default '', p_nick text default 'Người chơi')
returns setof rooms language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  select * into r from rooms where id = upper(p_id) for update;
  if r.id is null then raise exception 'phong_khong_ton_tai'; end if;
  if r.status not in ('lobby', 'playing') then raise exception 'phong_da_dong'; end if;
  if not exists (select 1 from room_players where room_id = r.id and user_id = auth.uid()) then
    if r.pass_hash is not null and r.pass_hash <> crypt(coalesce(p_pass, ''), r.pass_hash) then raise exception 'sai_mat_khau_phong'; end if;
    if r.n_players >= r.max_players then raise exception 'phong_day'; end if;
    insert into room_players (room_id, user_id, nick) values (r.id, auth.uid(), p_nick);
    update rooms set n_players = n_players + 1 where id = r.id;
  end if;
  return query select * from rooms where id = r.id;
end $$;

create or replace function leave_room(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare r rooms; nxt record;
begin
  delete from room_players where room_id = upper(p_id) and user_id = auth.uid();
  if not found then return; end if;
  update rooms set n_players = greatest(n_players - 1, 0) where id = upper(p_id) returning * into r;
  if r.n_players = 0 then update rooms set status = 'cancelled' where id = r.id; return; end if;
  if r.host_id = auth.uid() then   -- chủ phòng rời: trao quyền cho người vào sớm nhất
    select user_id, nick into nxt from room_players where room_id = r.id order by joined_at limit 1;
    update rooms set host_id = nxt.user_id, host_nick = nxt.nick where id = r.id;
  end if;
end $$;

create or replace function kick_player(p_id text, p_uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from rooms where id = upper(p_id) and host_id = auth.uid()) then raise exception 'khong_phai_chu_phong'; end if;
  delete from room_players where room_id = upper(p_id) and user_id = p_uid and user_id <> auth.uid();
  if found then update rooms set n_players = greatest(n_players - 1, 0) where id = upper(p_id); end if;
end $$;

create or replace function update_room(p_id text, p_game text, p_config jsonb, p_max integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  update rooms set game = p_game, config = coalesce(p_config, config), max_players = least(greatest(p_max, n_players, 1), 20)
  where id = upper(p_id) and host_id = auth.uid() and status = 'lobby';
  if not found then raise exception 'khong_sua_duoc_phong'; end if;
end $$;

-- Ghi trạng thái ván chơi kiểu compare-and-swap: chỉ ghi khi version khớp (tránh hai máy ghi đè nhau)
create or replace function room_cas(p_id text, p_version integer, p_state jsonb, p_status text default null) returns setof rooms
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from room_players where room_id = upper(p_id) and user_id = auth.uid()) then raise exception 'khong_o_trong_phong'; end if;
  return query
    update rooms set state = p_state, version = version + 1, status = coalesce(p_status::room_status, status)
    where id = upper(p_id) and version = p_version returning *;
end $$;

create or replace function set_my_data(p_id text, p_data jsonb) returns void
language sql security definer set search_path = public as $$
  update room_players set data = p_data where room_id = upper(p_id) and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Quyền gọi hàm: chỉ người đã đăng nhập (trừ nick_taken dùng cả lúc đăng ký)
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from anon;
grant execute on function nick_taken(text) to anon, authenticated;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: phòng chơi và tin nhắn cập nhật tức thì
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table rooms, room_players, messages;

-- Gán chủ ứng dụng (thay email rồi chạy một lần):
-- insert into perks (user_id, role) select id, 'owner' from auth.users where email = 'email-cua-ban@example.com'
--   on conflict (user_id) do update set role = 'owner', expires_at = null;
