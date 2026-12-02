import { Avatar, Center, Flex, Space, Text } from "@mantine/core";
import { IconLink, IconMapPinPin } from "@tabler/icons-react";

import type { ProfileType } from "@engineer-sns/shared";

interface ProfileHeaderProps {
	user: ProfileType;
}

export const ProfileHeader = ({ user }: ProfileHeaderProps) => {
	return (
		<>
			<Center>
				<Avatar src={user.profile_image_url} alt="プロフィール画像" size={120} />
			</Center>
			<Text size="xl" fw="bold" ta="center" mt="md">
				{user.name}
			</Text>
			<Text c="dimmed" ta="center">
				@{user.username}
			</Text>
			{user.bio && (
				<Text ta="center" mt="md">
					{user.bio}
				</Text>
			)}
			{user.location && (
				<Flex justify="center" align="center" mt="sm">
					<IconMapPinPin size="1.2rem" />
					<Space w={10} />
					<Text c="dimmed" ta="center">
						{user.location}
					</Text>
				</Flex>
			)}
			{user.website && (
				<Flex justify="center" align="center" mt="sm">
					<IconLink size="1.2rem" />
					<Space w={10} />
					<a href={user.website} style={{ color: "var(--app-color-link)" }}>
						{user.website}
					</a>
				</Flex>
			)}
		</>
	);
};
