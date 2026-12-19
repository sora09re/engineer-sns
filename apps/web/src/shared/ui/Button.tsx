import type { JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";

import { Loader } from "./Loader";

type Variant = "filled" | "outline" | "dark-outline" | "subtle" | "default" | "danger";

interface ButtonStyle {
	variant?: Variant;
	fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
	filled: "border-transparent bg-primary text-white hover:bg-primary-hover",
	danger: "border-transparent bg-danger text-white hover:bg-danger-hover",
	outline: "border-primary text-primary hover:bg-primary/5",
	"dark-outline": "border-outline text-outline hover:bg-outline-hover",
	subtle: "border-transparent text-primary hover:bg-hover",
	default: "border-input-border bg-surface text-text hover:bg-hover",
};

export const buttonClass = (style: ButtonStyle = {}) => {
	return [
		"relative inline-flex h-9 cursor-pointer items-center border justify-center gap-2 rounded-sm px-[18px] text-sm leading-none font-semibold no-underline select-none active:translate-y-px",
		"disabled:cursor-not-allowed disabled:active:translate-y-0 [&:disabled:not([data-loading])]:border-transparent [&:disabled:not([data-loading])]:bg-disabled [&:disabled:not([data-loading])]:text-disabled-text",
		variants[style.variant ?? "filled"],
		{ "w-full": style.fullWidth ?? false },
	];
};

interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyle {
	loading?: boolean;
}

export const Button = (props: ButtonProps) => {
	const rest = omit(
		props,
		"variant",
		"fullWidth",
		"loading",
		"disabled",
		"class",
		"children",
		"type",
	);
	return (
		<button
			type={props.type ?? "button"}
			class={[buttonClass({ variant: props.variant, fullWidth: props.fullWidth }), props.class]}
			disabled={props.disabled || props.loading}
			data-loading={props.loading || undefined}
			{...rest}
		>
			<Show when={props.loading}>
				<span class="absolute inset-0 flex items-center justify-center">
					<Loader size="sm" class="text-inherit!" />
				</span>
			</Show>
			<span class={["inline-flex items-center gap-2", { invisible: props.loading }]}>
				{props.children}
			</span>
		</button>
	);
};
