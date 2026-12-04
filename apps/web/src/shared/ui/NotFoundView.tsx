import { Button, Stack, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { FullScreenCenter } from "./FullScreenCenter";

export const NotFoundView = () => {
	return (
		<FullScreenCenter>
			<Stack align="center">
				<Text>ページが見つかりません。</Text>
				<Button component={Link} to="/" variant="outline">
					ホームへ戻る
				</Button>
			</Stack>
		</FullScreenCenter>
	);
};
