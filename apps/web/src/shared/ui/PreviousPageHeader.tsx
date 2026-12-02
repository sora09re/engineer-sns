import { Group, Text, UnstyledButton } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import { useRouter } from "@tanstack/react-router";

export const PreviousPageHeader = () => {
	const router = useRouter();

	return (
		<UnstyledButton
			display="block"
			w="100%"
			p="md"
			style={{ borderBottom: "1px solid var(--app-color-border)" }}
			onClick={() => {
				router.history.back();
			}}
		>
			<Group gap="sm">
				<IconArrowLeft size="1.5rem" />
				<Text fw="bold">戻る</Text>
			</Group>
		</UnstyledButton>
	);
};
