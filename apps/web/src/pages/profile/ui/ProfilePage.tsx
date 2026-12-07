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

	return (
		<>
			<div className="w-full border-b border-border p-6">
				<ProfileHeader user={profile} />
				<ProfileStats user={profile} />
				<div className="flex justify-center">
					{profile.relation === "self" ? (
						<EditProfileButton currentUser={currentUser} />
					) : (
						<FollowButton user={profile} />
					)}
				</div>
			</div>
			{posts.data.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
			<NextPageSentinel query={posts} />
		</>
	);
};
