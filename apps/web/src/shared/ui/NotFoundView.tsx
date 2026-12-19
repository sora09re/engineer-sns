import { buttonClass } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const NotFoundView = () => {
	return (
		<FullScreenCenter>
			<div class="flex flex-col items-center gap-4">
				<p>ページが見つかりません。</p>
				<a href="/" class={buttonClass({ variant: "outline" })}>
					ホームへ戻る
				</a>
			</div>
		</FullScreenCenter>
	);
};
