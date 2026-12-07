import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId, For, onFlush, Show } from "solid-js";

import { useDismiss } from "./useDismiss";

interface MenuItem {
	label: string;
	icon?: () => JSX.Element;
	danger?: boolean;
	onClick: () => void;
}

interface MenuProps {
	label: string;
	trigger: JSX.Element;
	items: MenuItem[];
	class?: string;
}

const moveFocus = (menu: HTMLElement | undefined, step: number) => {
	const items = [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
	const index = items.indexOf(document.activeElement as HTMLElement);
	const next = index === -1 ? (step > 0 ? 0 : items.length - 1) : index + step;
	items.at(next % items.length)?.focus();
};

export const Menu = (props: MenuProps) => {
	const [opened, setOpened] = createSignal(false);
	let root!: HTMLDivElement;
	let menu: HTMLDivElement | undefined;
	let trigger!: HTMLButtonElement;
	const menuId = createUniqueId();
	useDismiss(
		opened,
		() => setOpened(false),
		() => root,
	);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (!opened()) {
				setOpened(true);
				requestAnimationFrame(() => moveFocus(menu, 1));
				return;
			}
			moveFocus(menu, event.key === "ArrowDown" ? 1 : -1);
		}
		if (event.key === "Escape" && opened()) {
			setOpened(false);
			trigger.focus();
		}
	};

	return (
		<div
			ref={(element) => {
				root = element;
			}}
			class={props.class ?? "relative"}
			onKeyDown={onKeyDown}
		>
			<button
				ref={(element) => {
					trigger = element;
				}}
				type="button"
				aria-label={props.label}
				aria-haspopup="menu"
				aria-expanded={opened() ? "true" : "false"}
				aria-controls={opened() ? menuId : undefined}
				class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-bright hover:bg-hover dark:text-gray-0 active:translate-y-px aria-expanded:bg-hover"
				onClick={() => setOpened((prev) => !prev)}
			>
				{props.trigger}
			</button>
			<Show when={opened()}>
				<div
					ref={(element) => {
						menu = element;
					}}
					id={menuId}
					role="menu"
					aria-label={props.label}
					class="absolute top-full -right-5 z-10 mt-1 w-[200px] rounded-sm border border-border bg-surface p-1 shadow-md"
				>
					<For each={props.items}>
						{(item) => {
							return (
								<button
									type="button"
									role="menuitem"
									class={[
										"flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm font-bold outline-none hover:bg-hover focus-visible:bg-hover",
										item.danger ? "text-danger" : "text-text",
									]}
									onClick={() => {
										onFlush(() => setOpened(false));
										item.onClick();
									}}
								>
									{item.icon?.()}
									{item.label}
								</button>
							);
						}}
					</For>
				</div>
			</Show>
		</div>
	);
};
