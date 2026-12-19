import { useInfiniteQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import { FollowButton } from "@/features/toggle-follow";
import { userPostsQuery } from "@/entities/post";
import { ProfileHeader, ProfileStats, userProfileDetail, useCurrentUser } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

import { EditProfileButton } from "./EditProfileButton";

interface ProfilePageProps {
	userId: string;
}

export const ProfilePage = (props: ProfilePageProps) => {
	const currentUser = useCurrentUser();
	const profile = userProfileDetail.useData(() => props.userId);
	const posts = useInfiniteQuery(() => userPostsQuery(props.userId));

	return (
		<>
			<div class="w-full border-b border-border p-6">
				<ProfileHeader user={profile()} />
				<ProfileStats user={profile()} />
				<div class="flex justify-center">
					<Show when={profile().relation === "self"} fallback={<FollowButton user={profile()} />}>
						<EditProfileButton currentUser={currentUser()} />
					</Show>
				</div>
			</div>
			<For each={posts.data}>{(post) => <Post post={post} />}</For>
			<NextPageSentinel query={posts} />
		</>
	);
};
