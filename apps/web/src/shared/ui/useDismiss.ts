import { type RefObject, useEffect } from "react";

export const useDismiss = (
	opened: boolean,
	close: () => void,
	root: RefObject<HTMLElement | null>,
) => {
	useEffect(() => {
		if (!opened) {
			return;
		}
		const onPointerDown = (event: PointerEvent) => {
			if (!root.current?.contains(event.target as Node)) {
				close();
			}
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				close();
			}
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [opened, close, root]);
};
