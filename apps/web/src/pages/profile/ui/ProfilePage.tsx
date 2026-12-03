import { Box, Center } from "@mantine/core";
import { useSuspenseQuery } from "@tanstack/react-query";

import { FollowButton } from "@/features/toggle-follow";
import { userPostsQuery } from "@/entities/post";
import { ProfileHeader, ProfileStats, userProfileDetail, useCurrentUser } from "@/entities/user";
import { Post } from "@/widgets/post-card";

import { EditProfileButton } from "./EditProfileButton";

interface ProfilePageProps {
	userId: string;
}

export const ProfilePage = ({ userId }: ProfilePageProps) => {
	const currentUser = useCurrentUser();
	const profile = userProfileDetail.useData(userId);
	const { data: posts } = useSuspenseQuery(userPostsQuery(userId));
	const isCurrentUser = currentUser.id === userId;

	return (
		<>
			<Box
				p="xl"
				w="100%"
				style={{
					borderBottom: "1px solid var(--app-color-border)",
				}}
			>
				<ProfileHeader user={profile} />
				<ProfileStats user={profile} />
				<Center>
					{isCurrentUser ? (
						<EditProfileButton currentUser={currentUser} />
					) : (
						<FollowButton user={profile} />
					)}
				</Center>
			</Box>
			{posts.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
		</>
	);
};
