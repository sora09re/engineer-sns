import { Link } from "@tanstack/solid-router";
import { Show } from "solid-js";

import { buttonClass, FullScreenCenter } from "@/shared/ui";

interface CallbackErrorPageProps {
	errorDescription?: string;
}

export const CallbackErrorPage = (props: CallbackErrorPageProps) => {
	return (
		<FullScreenCenter>
			<div class="flex flex-col items-center gap-4">
				<p>ログインに失敗しました。</p>
				<Show when={props.errorDescription}>
					<p class="text-sm text-dimmed">{props.errorDescription}</p>
				</Show>
				<Link to="/auth/signin" class={buttonClass({ variant: "outline" })}>
					ログインページへ戻る
				</Link>
			</div>
		</FullScreenCenter>
	);
};
