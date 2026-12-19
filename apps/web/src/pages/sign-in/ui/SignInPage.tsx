import { createSignal } from "solid-js";

import { errorNotification, notifications } from "@/shared/lib";
import { Button, FullScreenCenter } from "@/shared/ui";

import { signInWithGitHub } from "../api/signInWithGitHub";

export const SignInPage = () => {
	const [isPending, setIsPending] = createSignal(false);

	const handleSignIn = async () => {
		setIsPending(true);
		try {
			await signInWithGitHub();
		} catch {
			setIsPending(false);
			notifications.show({
				id: "signin-error",
				...errorNotification("ログインに失敗しました。"),
			});
		}
	};

	return (
		<FullScreenCenter>
			<div class="max-w-[600px] p-6">
				<h1 class="mb-10 text-center text-[1.625rem] leading-[1.35] font-bold">ログインページ</h1>
				<div class="mb-10">
					<p>このアプリはエンジニア向けのSNSアプリです。</p>
					<p>そのため、ログイン方法はGithub でのログインのみになります。</p>
				</div>
				<p class="mb-5">
					採用担当の方は「Githubでログイン」ボタン押下後に表示されるGithubログイン画面にて下記の情報をご入力ください。
				</p>
				<div class="mb-5">
					<p>【ログイン情報 (採用担当者用)】</p>
					<p>ユーザー名：Engineer-1234</p>
					<p>パスワード：EngineerTestUser1234</p>
				</div>
				<Button
					fullWidth
					variant="dark-outline"
					loading={isPending()}
					onClick={() => void handleSignIn()}
				>
					Githubでログイン
				</Button>
			</div>
		</FullScreenCenter>
	);
};
