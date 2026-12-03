-- 値の中身は変えないので、updated_at は動かさない。
-- 空白を落とすとほかのユーザーネームと重なる行があれば、一意制約で失敗して何も変えない。

alter table public.users disable trigger users_set_updated_at;

update public.users
set
	name = regexp_replace(name, '^[[:space:]　]+|[[:space:]　]+$', '', 'g'),
	username = regexp_replace(username, '^[[:space:]　]+|[[:space:]　]+$', '', 'g'),
	email = regexp_replace(email, '^[[:space:]　]+|[[:space:]　]+$', '', 'g')
where
	name ~ '^[[:space:]　]|[[:space:]　]$'
	or username ~ '^[[:space:]　]|[[:space:]　]$'
	or email ~ '^[[:space:]　]|[[:space:]　]$';

alter table public.users enable trigger users_set_updated_at;
