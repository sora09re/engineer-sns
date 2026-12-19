import { type Accessor, createEffect } from "solid-js";

export const useDismiss = (
	opened: Accessor<boolean>,
	close: () => void,
	root: () => HTMLElement | undefined,
	trigger: () => HTMLElement | undefined,
) => {
	createEffect(opened, (isOpened) => {
		if (!isOpened) {
			return;
		}
		const onPointerDown = (event: PointerEvent) => {
			if (!(event.target instanceof Node) || !root()?.contains(event.target)) {
				close();
			}
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				close();
				trigger()?.focus();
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
