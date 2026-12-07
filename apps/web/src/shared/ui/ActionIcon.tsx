import type { ButtonHTMLAttributes } from "react";

export const ActionIcon = ({
	className = "",
	type = "button",
	...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => {
	return (
		<button
			type={type}
			className={`inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-gray-7 hover:bg-hover active:translate-y-px dark:text-dark-0 ${className}`}
			{...props}
		/>
	);
};
