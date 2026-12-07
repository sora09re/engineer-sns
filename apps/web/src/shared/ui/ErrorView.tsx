import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";

import { Button } from "./Button";
import { FullScreenCenter } from "./FullScreenCenter";

export const ErrorView = ({ error, reset }: ErrorComponentProps) => {
	const router = useRouter();

	return (
		<FullScreenCenter>
			<div className="flex flex-col items-center gap-4">
				<p>エラーが発生しました。</p>
				<p className="text-sm text-dimmed">
					{error instanceof Error ? error.message : String(error)}
				</p>
				<Button
					variant="outline"
					onClick={() => {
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
