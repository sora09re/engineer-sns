import { Box, Center } from "@mantine/core";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { FollowButton } from "@/features/toggle-follow";
import { userPostsQuery } from "@/entities/post";
import { ProfileHeader, ProfileStats, userProfileDetail, useCurrentUser } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

import { EditProfileButton } from "./EditProfileButton";

interface ProfilePageProps {
	userId: string;
}

export const ProfilePage = ({ userId }: ProfilePageProps) => {
	const currentUser = useCurrentUser();
	const profile = userProfileDetail.useData(userId);
	const posts = useSuspenseInfiniteQuery(userPostsQuery(userId));
	const isCurrentUser = currentUser.id === userId;

	return (
		<>
			<Box
				p="xl"
				w="100%"
				style={{
					borderBottom: "var(--app-border)",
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
			{posts.data.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
			<NextPageSentinel query={posts} />
		</>
	);
};
