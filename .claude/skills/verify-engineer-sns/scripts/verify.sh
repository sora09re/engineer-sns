#!/usr/bin/env bash
set -euo pipefail

SCRIPTS="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(git -C "$SCRIPTS" rev-parse --show-toplevel)"
STATE_DIR="$ROOT/.verify/run"
STATE="$STATE_DIR/state.env"
WEB_PORT="${VERIFY_WEB_PORT:-5189}"
API_PORT="${VERIFY_API_PORT:-8798}"
SLOW_API_PORT=$((API_PORT + 1))
SLOW_DB_PORT=$((API_PORT + 2))
SLOW_API_ONE_WAY_MS=85
SLOW_DB_ONE_WAY_MS=75
DB_CONTAINER="supabase_db_engineer-sns"
SUPABASE_SKIP="studio,imgproxy,mailpit,edge-runtime,logflare,vector,supavisor,postgres-meta,realtime"

cd "$ROOT"

log() { printf '[verify] %s\n' "$*" >&2; }

port_owner() { lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null | head -1; }

descends_from() {
	local pid="$1" ancestor="$2"
	while [[ -n "$pid" && "$pid" != 0 && "$pid" != 1 ]]; do
		[[ "$pid" == "$ancestor" ]] && return 0
		pid="$(ps -o ppid= -p "$pid" 2>/dev/null | tr -d ' ')"
	done
	return 1
}

running_supabase_workdir() {
	docker inspect "$DB_CONTAINER" --format '{{if .State.Running}}{{index .Config.Labels "com.supabase.cli.workdir"}}{{end}}' 2>/dev/null || true
}

supabase_env() {
	pnpm exec supabase status -o env --workdir "$1" 2>/dev/null
}

wait_for() {
	local url="$1" label="$2" tries="${3:-90}" expect="${4:-200}"
	for _ in $(seq "$tries"); do
		if [[ "$(curl -sS -o /dev/null -w '%{http_code}' --max-time 2 "$url" 2>/dev/null)" == "$expect" ]]; then
			return 0
		fi
		sleep 1
	done
	log "$label が $url で応答しない"
	return 1
}

start_group() {
	local name="$1"
	shift
	perl -e 'setpgrp(0,0); exec @ARGV or die "exec: $!"' -- "$@" >"$STATE_DIR/$name.log" 2>&1 &
	echo $! >"$STATE_DIR/$name.pid"
	STARTED_GROUPS+=("$name")
}

stop_group() {
	local name="$1" pidfile="$STATE_DIR/$1.pid"
	[[ -f "$pidfile" ]] || return 0
	local pid
	pid="$(cat "$pidfile")"
	if kill -0 "$pid" 2>/dev/null; then
		kill -TERM -- "-$pid" 2>/dev/null || true
		for _ in $(seq 10); do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
		kill -KILL -- "-$pid" 2>/dev/null || true
		log "$name (pgid $pid) を止めた"
	fi
	rm -f "$pidfile"
}

STARTED_GROUPS=()
STARTED_SUPABASE=0
SUPABASE_WORKDIR=""

abort_up() {
	local status=$?
	trap - EXIT
	if [[ $status != 0 ]]; then
		log "起動に失敗したので、起動したプロセスを止める"
		local name
		for name in ${STARTED_GROUPS[@]+"${STARTED_GROUPS[@]}"}; do stop_group "$name" || true; done
		if [[ $STARTED_SUPABASE == 1 ]]; then
			pnpm exec supabase stop --workdir "$SUPABASE_WORKDIR" || true
		fi
		if [[ -f "$STATE_DIR/created-signing-keys" ]]; then
			rm -f supabase/signing_keys.json "$STATE_DIR/created-signing-keys"
		fi
		rm -f "$STATE" "$STATE.tmp"
	fi
	exit "$status"
}

cmd_up() {
	local slow=0
	case "${1:-}" in
	"") ;;
	--slow) slow=1 ;;
	*)
		log "up の引数は --slow だけ"
		exit 2
		;;
	esac
	mkdir -p "$STATE_DIR" "$ROOT/.verify/artifacts"
	if [[ -f "$STATE" ]] && [[ -f "$STATE_DIR/web.pid" ]] && kill -0 "$(cat "$STATE_DIR/web.pid")" 2>/dev/null; then
		log "すでに起動している。先に down するか doctor で状態を見る"
		exit 1
	fi
	local ports=("$WEB_PORT" "$API_PORT")
	[[ $slow == 0 ]] || ports+=("$SLOW_API_PORT" "$SLOW_DB_PORT")
	for port in "${ports[@]}"; do
		if [[ -n "$(port_owner "$port")" ]]; then
			log "ポート $port は別のプロセス (pid $(port_owner "$port")) が使っている。VERIFY_WEB_PORT / VERIFY_API_PORT で変える"
			exit 1
		fi
	done

	[[ -d node_modules ]] || pnpm install --frozen-lockfile
	rm -f "$STATE"
	trap abort_up EXIT

	local workdir
	STARTED_SUPABASE=0
	SUPABASE_WORKDIR=""
	workdir="$(running_supabase_workdir)"
	if [[ -z "$workdir" ]]; then
		log "ローカルの Supabase が動いていないので、このチェックアウトから起動する"
		if [[ ! -f supabase/signing_keys.json ]]; then
			echo '[]' >supabase/signing_keys.json
			pnpm exec supabase gen signing-key --algorithm ES256 >/dev/null
			touch "$STATE_DIR/created-signing-keys"
		fi
		SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID="${SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID:-dummy}" \
			SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET="${SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET:-dummy}" \
			pnpm exec supabase start -x "$SUPABASE_SKIP"
		workdir="$ROOT"
		SUPABASE_WORKDIR="$workdir"
		STARTED_SUPABASE=1
	else
		[[ -d "$workdir" ]] || workdir="$ROOT"
		log "動いている Supabase を共有する (workdir: $workdir)"
	fi

	local env_out
	env_out="$(supabase_env "$workdir")" || { log "supabase status が失敗した (workdir: $workdir)"; exit 1; }
	eval "$env_out"
	wait_for "$API_URL/auth/v1/health" "Supabase Auth" 60

	local api_db_url="$DB_URL" web_api_port="$API_PORT"
	if [[ $slow == 1 ]]; then
		[[ "$DB_URL" =~ :([0-9]+)/ ]] || { log "DB_URL からポートを読めない: $DB_URL"; exit 1; }
		local db_port="${BASH_REMATCH[1]}"
		start_group db-delay node "$SCRIPTS/delay-proxy.mts" "$SLOW_DB_PORT" "$db_port" "$SLOW_DB_ONE_WAY_MS"
		start_group api-delay node "$SCRIPTS/delay-proxy.mts" "$SLOW_API_PORT" "$API_PORT" "$SLOW_API_ONE_WAY_MS"
		api_db_url="${DB_URL/:$db_port\//:$SLOW_DB_PORT/}"
		web_api_port="$SLOW_API_PORT"
		log "遅延を足して動かす: web→API の往復 $((SLOW_API_ONE_WAY_MS * 2))ms、API→DB の往復 $((SLOW_DB_ONE_WAY_MS * 2))ms"
	fi

	start_group api env API_PORT="$API_PORT" DATABASE_URL="$api_db_url" SUPABASE_URL="$API_URL" SUPABASE_SECRET_KEY="$SECRET_KEY" \
		pnpm --filter @engineer-sns/api dev
	start_group web env API_PORT="$web_api_port" VITE_SUPABASE_URL="$API_URL" VITE_SUPABASE_ANON_KEY="$ANON_KEY" \
		pnpm --filter @engineer-sns/web dev --port "$WEB_PORT" --strictPort

	wait_for "http://localhost:$API_PORT/api/posts/timeline" "API" 90 401 || { tail -20 "$STATE_DIR/api.log" >&2; exit 1; }
	wait_for "http://localhost:$WEB_PORT/" "web" || { tail -20 "$STATE_DIR/web.log" >&2; exit 1; }
	wait_for "http://localhost:$WEB_PORT/api/posts/timeline" "web 経由の API プロキシ" 10 401
	{
		echo "VERIFY_WEB_PORT=$WEB_PORT"
		echo "VERIFY_API_PORT=$API_PORT"
		echo "VERIFY_WEB_URL=http://localhost:$WEB_PORT"
		echo "VERIFY_API_URL=http://localhost:$API_PORT"
		echo "VERIFY_SUPABASE_WORKDIR=$workdir"
		echo "VERIFY_STARTED_SUPABASE=$STARTED_SUPABASE"
		echo "VERIFY_SUPABASE_URL=$API_URL"
		echo "VERIFY_DB_URL=$DB_URL"
		echo "VERIFY_ANON_KEY=$ANON_KEY"
		echo "VERIFY_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY"
		echo "VERIFY_GIT_HEAD=$(git rev-parse HEAD)"
		echo "VERIFY_SLOW=$slow"
	} >"$STATE.tmp"
	mv "$STATE.tmp" "$STATE"
	trap - EXIT
	log "準備完了: web http://localhost:$WEB_PORT  API http://localhost:$API_PORT"
}

cmd_doctor() {
	local ok=1
	check() { if eval "$2"; then printf 'ok    %s\n' "$1"; else printf 'FAIL  %s\n' "$1"; ok=0; fi; }
	if [[ ! -f "$STATE" ]]; then
		echo "FAIL  .verify/run/state.env がない。up していない"
		exit 1
	fi
	# shellcheck disable=SC1090
	source "$STATE"
	check "API のプロセス (pgid $(cat "$STATE_DIR/api.pid" 2>/dev/null)) が生きている" 'kill -0 "$(cat "$STATE_DIR/api.pid" 2>/dev/null)" 2>/dev/null'
	check "web のプロセス (pgid $(cat "$STATE_DIR/web.pid" 2>/dev/null)) が生きている" 'kill -0 "$(cat "$STATE_DIR/web.pid" 2>/dev/null)" 2>/dev/null'
	check "ポート $VERIFY_API_PORT を持つのはこの run の API" 'descends_from "$(port_owner "$VERIFY_API_PORT")" "$(cat "$STATE_DIR/api.pid" 2>/dev/null)"'
	check "ポート $VERIFY_WEB_PORT を持つのはこの run の web" 'descends_from "$(port_owner "$VERIFY_WEB_PORT")" "$(cat "$STATE_DIR/web.pid" 2>/dev/null)"'
	if [[ "${VERIFY_SLOW:-0}" == 1 ]]; then
		check "web→API の遅延プロキシ (pgid $(cat "$STATE_DIR/api-delay.pid" 2>/dev/null)) が生きている" 'kill -0 "$(cat "$STATE_DIR/api-delay.pid" 2>/dev/null)" 2>/dev/null'
		check "API→DB の遅延プロキシ (pgid $(cat "$STATE_DIR/db-delay.pid" 2>/dev/null)) が生きている" 'kill -0 "$(cat "$STATE_DIR/db-delay.pid" 2>/dev/null)" 2>/dev/null'
	fi
	check "Supabase Auth が応答する ($VERIFY_SUPABASE_URL)" 'curl -fsS -o /dev/null --max-time 3 "$VERIFY_SUPABASE_URL/auth/v1/health"'
	check "service role key が有効 (admin API)" 'curl -fsS -o /dev/null --max-time 3 -H "apikey: $VERIFY_SERVICE_ROLE_KEY" -H "Authorization: Bearer $VERIFY_SERVICE_ROLE_KEY" "$VERIFY_SUPABASE_URL/auth/v1/admin/users?per_page=1"'
	check "web 経由で API が応答する (未ログインの timeline が 401)" '[[ "$(curl -sS -o /dev/null -w "%{http_code}" --max-time 5 "$VERIFY_WEB_URL/api/posts/timeline")" == 401 ]]'
	check "起動時のコミット ($VERIFY_GIT_HEAD) が今の HEAD と同じ (FAIL なら API の tsx watch が古いかもしれないので down と up をやり直す)" '[[ "$(git rev-parse HEAD)" == "$VERIFY_GIT_HEAD" ]]'
	local applied expected missing
	applied="$(docker exec "$DB_CONTAINER" psql -U postgres -Atc 'select version from supabase_migrations.schema_migrations' 2>/dev/null | sort)"
	expected="$(ls supabase/migrations | sed -n 's/^\([0-9]*\)_.*\.sql$/\1/p' | sort)"
	missing="$(comm -13 <(echo "$applied") <(echo "$expected") | tr '\n' ' ')"
	if [[ -z "$missing" ]]; then
		printf 'ok    共有の Supabase にこのチェックアウトのマイグレーションがすべて入っている\n'
	else
		printf 'warn  共有の Supabase に入っていないマイグレーションがある: %s(はまりどころを参照)\n' "$missing"
	fi
	[[ $ok == 1 ]] || exit 1
}

delete_verify_accounts() {
	# shellcheck disable=SC1090
	source "$STATE"
	local auth=(-H "apikey: $VERIFY_SERVICE_ROLE_KEY" -H "Authorization: Bearer $VERIFY_SERVICE_ROLE_KEY")
	local ids
	ids="$(curl -fsS "${auth[@]}" "$VERIFY_SUPABASE_URL/auth/v1/admin/users?per_page=1000" |
		node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const u of JSON.parse(s).users){if(u.email?.startsWith("verify-"))console.log(u.id)}})')" || return 0
	local n=0
	for id in $ids; do
		curl -fsS -o /dev/null -X DELETE "${auth[@]}" "$VERIFY_SUPABASE_URL/auth/v1/admin/users/$id" && n=$((n + 1))
	done
	log "verify-* のアカウントを $n 件消した"
}

cmd_down() {
	if [[ -f "$STATE" ]]; then
		delete_verify_accounts || log "アカウントの削除に失敗した (Supabase が止まっている?)"
	fi
	stop_group web
	stop_group api
	stop_group api-delay
	stop_group db-delay
	if [[ -f "$STATE" ]]; then
		# shellcheck disable=SC1090
		source "$STATE"
		if [[ "$VERIFY_STARTED_SUPABASE" == 1 ]]; then
			pnpm exec supabase stop --workdir "$VERIFY_SUPABASE_WORKDIR" || true
		fi
	fi
	if [[ -f "$STATE_DIR/created-signing-keys" ]]; then
		rm -f supabase/signing_keys.json "$STATE_DIR/created-signing-keys"
	fi
	rm -f "$STATE"
	log "片付けた。証拠は $ROOT/.verify/artifacts/ に残っている"
}

case "${1:-}" in
up) cmd_up "${@:2}" ;;
doctor) cmd_doctor ;;
down) cmd_down ;;
*)
	echo "usage: $0 up [--slow]|doctor|down" >&2
	exit 2
	;;
esac
