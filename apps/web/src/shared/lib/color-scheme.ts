import { useSyncExternalStore } from "react";

export type ColorScheme = "auto" | "light" | "dark";

const storageKey = "mantine-color-scheme-value";
const darkQuery = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

const stored = (): ColorScheme => {
	const value = window.localStorage.getItem(storageKey);
	return value === "light" || value === "dark" ? value : "auto";
};

const apply = (scheme: ColorScheme) => {
	const dark = scheme === "auto" ? window.matchMedia(darkQuery).matches : scheme === "dark";
	document.documentElement.setAttribute("data-color-scheme", dark ? "dark" : "light");
};

export const setColorScheme = (scheme: ColorScheme) => {
	window.localStorage.setItem(storageKey, scheme);
	apply(scheme);
	listeners.forEach((listener) => listener());
};

export const watchColorScheme = () => {
	const media = window.matchMedia(darkQuery);
	const onChange = () => apply(stored());
	apply(stored());
	media.addEventListener("change", onChange);
	return () => {
		media.removeEventListener("change", onChange);
	};
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export const useColorScheme = () => {
	return useSyncExternalStore(subscribe, stored);
};
