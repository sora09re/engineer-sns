import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId, Show } from "solid-js";

import { useDismiss } from "./useDismiss";

interface PopoverProps {
	label: string;
	trigger: JSX.Element;
	children: JSX.Element;
}

export const Popover = (props: PopoverProps) => {
	const [opened, setOpened] = createSignal(false);
	let root!: HTMLDivElement;
	let trigger!: HTMLButtonElement;
	const id = createUniqueId();
	useDismiss(
		opened,
		() => setOpened(false),
		() => root,
		() => trigger,
	);

	return (
		<div
			ref={(element) => {
				root = element;
			}}
			class="relative"
		>
			<button
				ref={(element) => {
					trigger = element;
				}}
				type="button"
				aria-label={props.label}
				aria-expanded={opened() ? "true" : "false"}
				aria-controls={opened() ? id : undefined}
				class="block cursor-pointer text-left"
				onClick={() => setOpened((prev) => !prev)}
			>
				{props.trigger}
			</button>
			<Show when={opened()}>
				<div
					id={id}
					class="absolute bottom-full left-0 z-10 mb-2 w-60 rounded-sm border border-border bg-surface px-4 py-3 shadow-md"
				>
					{props.children}
				</div>
			</Show>
		</div>
	);
};
