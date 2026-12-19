import { type KeyboardEvent, type ReactNode, useId } from "react";

interface Tab<V extends string> {
	value: V;
	label: string;
	panel: ReactNode;
}

interface TabsProps<V extends string> {
	value: V;
	onChange: (value: V) => void;
	tabs: Tab<V>[];
}

export const Tabs = <V extends string>({ value, onChange, tabs }: TabsProps<V>) => {
	const id = useId();
	const tabId = (tab: V) => `${id}-tab-${tab}`;
	const panelId = (tab: V) => `${id}-panel-${tab}`;
	const active = tabs.find((tab) => tab.value === value) ?? tabs[0];

	const onKeyDown = (event: KeyboardEvent) => {
		const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
		if (step === 0) {
			return;
		}
		const index = tabs.findIndex((tab) => tab.value === value);
		const next = tabs[(index + step + tabs.length) % tabs.length];
		if (!next) {
			return;
		}
		onChange(next.value);
		document.getElementById(tabId(next.value))?.focus();
	};

	return (
		<div className="mt-4">
			<div
				role="tablist"
				className="relative flex before:absolute before:inset-x-0 before:bottom-0 before:border-b-2 before:border-border"
				onKeyDown={onKeyDown}
			>
				{tabs.map((tab) => {
					const selected = tab.value === value;
					return (
						<button
							key={tab.value}
							id={tabId(tab.value)}
							type="button"
							role="tab"
							aria-selected={selected}
							aria-controls={panelId(tab.value)}
							tabIndex={selected ? 0 : -1}
							className={`relative flex-1 cursor-pointer rounded-t-sm border-b-2 px-4 py-2.5 text-center text-sm leading-none hover:bg-hover ${selected ? "border-primary" : "border-transparent hover:border-border"}`}
							onClick={() => onChange(tab.value)}
						>
							{tab.label}
						</button>
					);
				})}
			</div>
			{active && (
				<div role="tabpanel" id={panelId(active.value)} aria-labelledby={tabId(active.value)}>
					{active.panel}
				</div>
			)}
		</div>
	);
};
