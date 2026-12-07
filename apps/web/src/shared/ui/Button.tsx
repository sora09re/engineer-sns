import type { ButtonHTMLAttributes } from "react";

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

export const buttonClass = ({ variant = "filled", fullWidth = false }: ButtonStyle = {}) => {
	return [
		"relative inline-flex h-9 cursor-pointer items-center border justify-center gap-2 rounded-sm px-[18px] text-sm leading-none font-semibold no-underline select-none active:translate-y-px",
		"disabled:cursor-not-allowed disabled:active:translate-y-0 [&:disabled:not([data-loading])]:border-transparent [&:disabled:not([data-loading])]:bg-disabled [&:disabled:not([data-loading])]:text-disabled-text",
		variants[variant],
		fullWidth ? "w-full" : "",
	].join(" ");
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyle {
	loading?: boolean;
}

export const Button = ({
	variant,
	fullWidth,
	loading = false,
	disabled,
	className = "",
	children,
	type = "button",
	...props
}: ButtonProps) => {
	return (
		<button
			type={type}
			className={`${buttonClass({ variant, fullWidth })} ${className}`}
			disabled={disabled || loading}
			data-loading={loading || undefined}
			{...props}
		>
			{loading && (
				<span className="absolute inset-0 flex items-center justify-center">
					<Loader size="sm" className="text-inherit!" />
				</span>
			)}
			<span className={`inline-flex items-center gap-2 ${loading ? "invisible" : ""}`}>
				{children}
			</span>
		</button>
	);
};
