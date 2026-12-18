import { useSyncExternalStore } from "react";

export type ColorScheme = "auto" | "light" | "dark";

const storageKey = "mantine-color-scheme-value";
const darkQuery = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

let unsaved: ColorScheme | null = null;

const stored = (): ColorScheme => {
	if (unsaved !== null) {
		return unsaved;
	}
	try {
		const value = window.localStorage.getItem(storageKey);
		return value === "light" || value === "dark" ? value : "auto";
	} catch {
		return "auto";
	}
};

const apply = (scheme: ColorScheme) => {
	const dark = scheme === "auto" ? window.matchMedia(darkQuery).matches : scheme === "dark";
	document.documentElement.setAttribute("data-color-scheme", dark ? "dark" : "light");
};

export const setColorScheme = (scheme: ColorScheme) => {
	try {
		window.localStorage.setItem(storageKey, scheme);
		unsaved = null;
	} catch {
		unsaved = scheme;
	}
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
