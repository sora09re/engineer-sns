import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

const sizes = {
	sm: "size-[18px] border-2",
	notice: "size-7 border-[3px]",
	md: "size-9 border-4",
} as const;

interface LoaderProps extends JSX.HTMLAttributes<HTMLSpanElement> {
	size?: keyof typeof sizes;
}

export const Loader = (props: LoaderProps) => {
	const rest = omit(props, "size", "class");
	return (
		<span
			class={[
				"inline-block animate-spin rounded-full border-current border-r-transparent text-primary",
				sizes[props.size ?? "md"],
				props.class,
			]}
			{...rest}
		/>
	);
};
