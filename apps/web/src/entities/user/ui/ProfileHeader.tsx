import { Show } from "solid-js";

import type { UserProfile } from "@/shared/api";
import { Avatar, IconLink, IconMapPinPin } from "@/shared/ui";

interface ProfileHeaderProps {
	user: UserProfile;
}

export const ProfileHeader = (props: ProfileHeaderProps) => {
	return (
		<>
			<div class="flex justify-center">
				<Avatar src={props.user.profileImageUrl} alt="プロフィール画像" size={120} />
			</div>
			<p class="mt-4 text-center text-xl font-bold">{props.user.name}</p>
			<p class="text-center text-dimmed">@{props.user.username}</p>
			<Show when={props.user.bio}>
				<p class="mt-4 text-center">{props.user.bio}</p>
			</Show>
			<Show when={props.user.location}>
				<div class="mt-3 flex items-center justify-center gap-2.5">
					<IconMapPinPin size="1.2rem" />
					<span class="text-dimmed">{props.user.location}</span>
				</div>
			</Show>
			<Show when={props.user.website}>
				{(website) => (
					<div class="mt-3 flex items-center justify-center gap-2.5">
						<IconLink size="1.2rem" />
						<a href={website()} class="text-link underline">
							{website()}
						</a>
					</div>
				)}
			</Show>
		</>
	);
};
