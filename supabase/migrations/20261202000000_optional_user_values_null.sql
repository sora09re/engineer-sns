-- ユーザーの任意の項目（自己紹介・場所・ウェブサイト・プロフィール画像）の「未入力」を null だけにする。
-- API は空文字や空白だけの値を null に変えて保存する。それより前に保存された空の値を、ここで null に直す。
-- 値の中身は変えないので、updated_at は動かさない。

alter table public.users disable trigger users_set_updated_at;

update public.users
set
	bio = case when bio ~ '^[[:space:]　]*$' then null else bio end,
	location = case when location ~ '^[[:space:]　]*$' then null else location end,
	website = case when website ~ '^[[:space:]　]*$' then null else website end,
	profile_image_url = case when profile_image_url ~ '^[[:space:]　]*$' then null else profile_image_url end
where
	bio ~ '^[[:space:]　]*$'
	or location ~ '^[[:space:]　]*$'
	or website ~ '^[[:space:]　]*$'
	or profile_image_url ~ '^[[:space:]　]*$';

alter table public.users enable trigger users_set_updated_at;
