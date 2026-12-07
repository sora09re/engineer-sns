import { type ErrorComponentProps, useRouter } from "@tanstack/solid-router";

import { Button } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const ErrorView = (props: ErrorComponentProps) => {
	const router = useRouter();

	return (
		<FullScreenCenter>
			<div class="flex flex-col items-center gap-4">
				<p>エラーが発生しました。</p>
				<p class="text-sm text-dimmed">
					{props.error instanceof Error ? props.error.message : String(props.error)}
				</p>
				<Button
					variant="outline"
					onClick={() => {
						props.reset();
						void router.invalidate();
					}}
				>
					再読み込み
				</Button>
			</div>
		</FullScreenCenter>
	);
};
