import { IconUserCircle } from "@tabler/icons-react";

interface AvatarProps {
	src?: string | null;
	alt?: string;
	size?: number;
}

export const Avatar = ({ src, alt, size = 38 }: AvatarProps) => {
	return (
		<span
			className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-gray-0 text-gray-6 dark:bg-dark-5 dark:text-dark-0"
			style={{ width: size, height: size }}
		>
			{src ? (
				<img src={src} alt={alt} className="size-full object-cover" />
			) : (
				<IconUserCircle size="70%" stroke={1.5} role={alt ? "img" : undefined} aria-label={alt} />
			)}
		</span>
	);
};
