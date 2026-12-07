import type { HTMLAttributes } from "react";

const sizes = {
	sm: "size-[18px] border-2",
	notice: "size-7 border-[3px]",
	md: "size-9 border-4",
} as const;

interface LoaderProps extends HTMLAttributes<HTMLSpanElement> {
	size?: keyof typeof sizes;
}

export const Loader = ({ size = "md", className = "", ...props }: LoaderProps) => {
	return (
		<span
			className={`inline-block animate-spin rounded-full border-current border-r-transparent text-primary ${sizes[size]} ${className}`}
			{...props}
		/>
	);
};
