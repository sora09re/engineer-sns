import { Group, Text, UnstyledButton } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";

import { useGoBack } from "@/shared/lib";

export const PreviousPageHeader = () => {
	const goBack = useGoBack();

	return (
		<UnstyledButton
			display="block"
			w="100%"
			p="md"
			style={{ borderBottom: "var(--app-border)" }}
			onClick={goBack}
		>
			<Group gap="sm">
				<IconArrowLeft size="1.5rem" />
				<Text fw="bold">戻る</Text>
			</Group>
		</UnstyledButton>
	);
};
