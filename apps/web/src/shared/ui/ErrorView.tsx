import { type ErrorComponentProps, useRouter } from "@tanstack/solid-router";

import { ApiError } from "../api/response";
import { Button } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const ErrorView = (props: ErrorComponentProps) => {
	const router = useRouter();

	return (
		<FullScreenCenter>
			<div class="flex flex-col items-center gap-4">
				<p>エラーが発生しました。</p>
				<p class="text-sm text-dimmed">
					{props.error instanceof ApiError
						? props.error.message
						: "時間をおいて再度お試しください。"}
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
