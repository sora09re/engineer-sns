import { IconLink, IconMapPinPin } from "@tabler/icons-react";

import type { UserProfile } from "@/shared/api";
import { Avatar } from "@/shared/ui";

interface ProfileHeaderProps {
	user: UserProfile;
}

export const ProfileHeader = ({ user }: ProfileHeaderProps) => {
	return (
		<>
			<div className="flex justify-center">
				<Avatar src={user.profileImageUrl} alt="プロフィール画像" size={120} />
			</div>
			<p className="mt-4 text-center text-xl font-bold">{user.name}</p>
			<p className="text-center text-dimmed">@{user.username}</p>
			{user.bio && <p className="mt-4 text-center">{user.bio}</p>}
			{user.location && (
				<div className="mt-3 flex items-center justify-center gap-2.5">
					<IconMapPinPin size="1.2rem" />
					<span className="text-dimmed">{user.location}</span>
				</div>
			)}
			{user.website && (
				<div className="mt-3 flex items-center justify-center gap-2.5">
					<IconLink size="1.2rem" />
					<a href={user.website} className="text-link underline">
						{user.website}
					</a>
				</div>
			)}
		</>
	);
};
