import { type Accessor, createEffect } from "solid-js";

export const useDismiss = (
	opened: Accessor<boolean>,
	close: () => void,
	root: () => HTMLElement,
) => {
	createEffect(opened, (isOpened) => {
		if (!isOpened) {
			return;
		}
		const onPointerDown = (event: PointerEvent) => {
			if (!root().contains(event.target as Node)) {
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
	});
};
