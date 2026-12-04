import { Button, Stack, Text } from "@mantine/core";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { FullScreenCenter } from "./FullScreenCenter";

export const ErrorView = ({ error, reset }: ErrorComponentProps) => {
	const router = useRouter();

	return (
		<FullScreenCenter>
			<Stack align="center">
				<Text>エラーが発生しました。</Text>
				<Text size="sm" c="dimmed">
					{error instanceof Error ? error.message : String(error)}
				</Text>
				<Button
					variant="outline"
					onClick={() => {
						reset();
						void router.invalidate();
					}}
				>
					再読み込み
				</Button>
			</Stack>
		</FullScreenCenter>
	);
};
