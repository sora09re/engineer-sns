import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

export const ActionIcon = (props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) => {
	const rest = omit(props, "class", "type");
	return (
		<button
			type={props.type ?? "button"}
			class={[
				"inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-gray-7 hover:bg-hover active:translate-y-px dark:text-dark-0",
				props.class,
			]}
			{...rest}
		/>
	);
};
