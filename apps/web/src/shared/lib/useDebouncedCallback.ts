import { onSettled } from "solid-js";

export const useDebouncedCallback = <A extends unknown[]>(
	callback: (...args: A) => void,
	delay: number,
) => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	onSettled(() => {
		return () => {
			clearTimeout(timer);
		};
	});
	return (...args: A) => {
		clearTimeout(timer);
		timer = setTimeout(() => callback(...args), delay);
	};
};
