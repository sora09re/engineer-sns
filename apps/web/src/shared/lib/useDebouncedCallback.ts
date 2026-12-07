import { useEffect, useRef } from "react";

export const useDebouncedCallback = <A extends unknown[]>(
	callback: (...args: A) => void,
	delay: number,
) => {
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const latest = useRef(callback);
	useEffect(() => {
		latest.current = callback;
	});
	useEffect(() => {
		return () => {
			clearTimeout(timer.current);
		};
	}, []);
	return (...args: A) => {
		clearTimeout(timer.current);
		timer.current = setTimeout(() => latest.current(...args), delay);
	};
};
