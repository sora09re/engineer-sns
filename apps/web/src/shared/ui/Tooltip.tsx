import type { JSX } from "@solidjs/web";

const positions = {
	bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
	right: "left-full top-1/2 ml-2 -translate-y-1/2",
} as const;

interface TooltipProps {
	label: string;
	position: keyof typeof positions;
	children: JSX.Element;
}

export const Tooltip = (props: TooltipProps) => {
	return (
		<span class="group/tooltip relative inline-flex">
			{props.children}
			<span
				role="tooltip"
				class={[
					"pointer-events-none absolute z-20 hidden rounded-sm bg-gray-9 px-2.5 py-1 text-sm whitespace-nowrap text-white group-hover/tooltip:block group-has-[:focus-visible]/tooltip:block dark:bg-gray-2 dark:text-black",
					positions[props.position],
				]}
			>
				{props.label}
			</span>
		</span>
	);
};
