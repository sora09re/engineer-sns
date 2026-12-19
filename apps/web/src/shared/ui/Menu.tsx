import { type KeyboardEvent, type ReactNode, useCallback, useId, useRef, useState } from "react";

import { useDismiss } from "./useDismiss";

interface MenuItem {
	label: string;
	icon?: ReactNode;
	danger?: boolean;
	onClick: () => void;
}

interface MenuProps {
	label: string;
	trigger: ReactNode;
	items: MenuItem[];
	className?: string;
}

const moveFocus = (menu: HTMLElement | null, step: number) => {
	const items = [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
	const index = items.indexOf(document.activeElement as HTMLElement);
	const next = index === -1 ? (step > 0 ? 0 : items.length - 1) : index + step;
	items.at(next % items.length)?.focus();
};

export const Menu = ({ label, trigger, items, className = "relative" }: MenuProps) => {
	const [opened, setOpened] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const menu = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuId = useId();
	const close = useCallback(() => {
		setOpened(false);
	}, []);
	useDismiss(opened, close, root);

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (!opened) {
				setOpened(true);
				requestAnimationFrame(() => moveFocus(menu.current, 1));
				return;
			}
			moveFocus(menu.current, event.key === "ArrowDown" ? 1 : -1);
		}
		if (event.key === "Escape" && opened) {
			setOpened(false);
			triggerRef.current?.focus();
		}
	};

	return (
		<div ref={root} className={className} onKeyDown={onKeyDown}>
			<button
				ref={triggerRef}
				type="button"
				aria-label={label}
				aria-haspopup="menu"
				aria-expanded={opened}
				aria-controls={opened ? menuId : undefined}
				className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-bright hover:bg-hover dark:text-gray-0 active:translate-y-px aria-expanded:bg-hover"
				onClick={() => setOpened((prev) => !prev)}
			>
				{trigger}
			</button>
			{opened && (
				<div
					ref={menu}
					id={menuId}
					role="menu"
					aria-label={label}
					onClick={(event) => event.stopPropagation()}
					className="absolute top-full -right-5 z-10 mt-1 w-[200px] rounded-sm border border-border bg-surface p-1 shadow-md"
				>
					{items.map((item) => {
						return (
							<button
								key={item.label}
								type="button"
								role="menuitem"
								className={`flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm font-bold outline-none hover:bg-hover focus-visible:bg-hover ${item.danger ? "text-danger" : "text-text"}`}
								onClick={() => {
									setOpened(false);
									item.onClick();
								}}
							>
								{item.icon}
								{item.label}
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
};
