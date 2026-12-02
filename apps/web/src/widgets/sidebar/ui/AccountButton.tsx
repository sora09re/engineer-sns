import { Avatar, Group, Popover, Text, UnstyledButton } from "@mantine/core";

import type { User } from "@engineer-sns/shared";

import { ColorSchemeControl } from "./ColorSchemeControl";

interface AccountButtonProps {
	currentUser: Pick<User, "name" | "username" | "profile_image_url">;
}

export const AccountButton = ({ currentUser }: AccountButtonProps) => {
	return (
		<Popover position="top-start" width={240} shadow="md" withinPortal>
			<Popover.Target>
				<UnstyledButton aria-label="アカウントメニュー">
					<Group>
						<Avatar src={currentUser.profile_image_url} size={40} />
						<div>
							<Text>{currentUser.name}</Text>
							<Text size="xs" c="dimmed">
								@{currentUser.username}
							</Text>
						</div>
					</Group>
				</UnstyledButton>
			</Popover.Target>
			<Popover.Dropdown>
				<Text size="xs" c="dimmed" mb="xs">
					テーマ
				</Text>
				<ColorSchemeControl />
			</Popover.Dropdown>
		</Popover>
	);
};
