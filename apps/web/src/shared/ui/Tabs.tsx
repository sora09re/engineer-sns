import type { JSX } from "@solidjs/web";
import { createUniqueId, For, onCleanup, Show } from "solid-js";

interface Tab<V extends string> {
	value: V;
	label: string;
	panel: () => JSX.Element;
}

interface TabsProps<V extends string> {
	value: V;
	onChange: (value: V) => void;
	tabs: Tab<V>[];
}

export const Tabs = <V extends string>(props: TabsProps<V>) => {
	const id = createUniqueId();
	const tabRefs = new Map<V, HTMLButtonElement>();
	const tabId = (tab: V) => `${id}-tab-${tab}`;
	const panelId = (tab: V) => `${id}-panel-${tab}`;
	const active = () => props.tabs.find((tab) => tab.value === props.value) ?? props.tabs[0];

	const onKeyDown = (event: KeyboardEvent) => {
		const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
		if (step === 0) {
			return;
		}
		event.preventDefault();
		const tabs = props.tabs;
		const index = tabs.findIndex((tab) => tab.value === props.value);
		const next = tabs[(index + step + tabs.length) % tabs.length];
		if (!next) {
			return;
		}
		props.onChange(next.value);
		tabRefs.get(next.value)?.focus();
	};

	return (
		<div class="mt-4">
			<div
				role="tablist"
				class="relative flex before:absolute before:inset-x-0 before:bottom-0 before:border-b-2 before:border-border"
				onKeyDown={onKeyDown}
			>
				<For each={props.tabs}>
					{(tab) => {
						const selected = () => tab.value === props.value;
						onCleanup(() => {
							tabRefs.delete(tab.value);
						});
						return (
							<button
								ref={(node) => {
									tabRefs.set(tab.value, node);
								}}
								id={tabId(tab.value)}
								type="button"
								role="tab"
								aria-selected={selected() ? "true" : "false"}
								aria-controls={selected() ? panelId(tab.value) : undefined}
								tabindex={selected() ? 0 : -1}
								class={[
									"relative flex-1 cursor-pointer rounded-t-sm border-b-2 px-4 py-2.5 text-center text-sm leading-none hover:bg-hover",
									selected() ? "border-primary" : "border-transparent hover:border-border",
								]}
								onClick={() => props.onChange(tab.value)}
							>
								{tab.label}
							</button>
						);
					}}
				</For>
			</div>
			<Show when={active()} keyed>
				{(tab) => (
					<div role="tabpanel" id={panelId(tab.value)} aria-labelledby={tabId(tab.value)}>
						{tab.panel()}
					</div>
				)}
			</Show>
		</div>
	);
};
