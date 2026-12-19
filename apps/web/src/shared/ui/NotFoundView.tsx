import { Link } from "@tanstack/solid-router";

import { buttonClass } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const NotFoundView = () => {
	return (
		<FullScreenCenter>
			<div class="flex flex-col items-center gap-4">
				<p>ページが見つかりません。</p>
				<Link to="/" class={buttonClass({ variant: "outline" })}>
					ホームへ戻る
				</Link>
			</div>
		</FullScreenCenter>
	);
};
