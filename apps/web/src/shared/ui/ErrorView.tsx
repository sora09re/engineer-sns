import { useQueryClient } from "@tanstack/solid-query";

import { ApiError } from "../api/response";
import { Button } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

interface ErrorViewProps {
	error: unknown;
	reset: () => void;
}

export const ErrorView = (props: ErrorViewProps) => {
	const queryClient = useQueryClient();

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
						void queryClient.resetQueries();
						props.reset();
					}}
				>
					再読み込み
				</Button>
			</div>
		</FullScreenCenter>
	);
};
