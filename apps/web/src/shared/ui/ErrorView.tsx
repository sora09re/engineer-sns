import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";

import { ApiError } from "../api/response";
import { Button } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const ErrorView = ({ error, reset }: ErrorComponentProps) => {
	const router = useRouter();
	const { reset: resetQueries } = useQueryErrorResetBoundary();

	return (
		<FullScreenCenter>
			<div className="flex flex-col items-center gap-4">
				<p>エラーが発生しました。</p>
				<p className="text-sm text-dimmed">
					{error instanceof ApiError ? error.message : "時間をおいて再度お試しください。"}
				</p>
				<Button
					variant="outline"
					onClick={() => {
						resetQueries();
						reset();
						void router.invalidate();
					}}
				>
					再読み込み
				</Button>
			</div>
		</FullScreenCenter>
	);
};
