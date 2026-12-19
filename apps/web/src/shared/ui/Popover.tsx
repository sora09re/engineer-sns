import { type ReactNode, useCallback, useId, useRef, useState } from "react";

import { useDismiss } from "./useDismiss";

interface PopoverProps {
	label: string;
	trigger: ReactNode;
	children: ReactNode;
}

export const Popover = ({ label, trigger, children }: PopoverProps) => {
	const [opened, setOpened] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const id = useId();
	const close = useCallback(() => {
		setOpened(false);
	}, []);
	useDismiss(opened, close, root, triggerRef);

	return (
		<div ref={root} className="relative">
			<button
				ref={triggerRef}
				type="button"
				aria-label={label}
				aria-expanded={opened}
				aria-controls={opened ? id : undefined}
				className="block cursor-pointer text-left"
				onClick={() => setOpened((prev) => !prev)}
			>
				{trigger}
			</button>
			{opened && (
				<div
					id={id}
					className="absolute bottom-full left-0 z-10 mb-2 w-60 rounded-sm border border-border bg-surface px-4 py-3 shadow-md"
				>
					{children}
				</div>
			)}
		</div>
	);
};
