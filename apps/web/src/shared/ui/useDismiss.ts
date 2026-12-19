import { type RefObject, useEffect } from "react";

export const useDismiss = (
	opened: boolean,
	close: () => void,
	root: RefObject<HTMLElement | null>,
	trigger: RefObject<HTMLElement | null>,
) => {
	useEffect(() => {
		if (!opened) {
			return;
		}
		const onPointerDown = (event: PointerEvent) => {
			if (!(event.target instanceof Node) || !root.current?.contains(event.target)) {
				close();
			}
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				close();
				trigger.current?.focus();
			}
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [opened, close, root, trigger]);
};
