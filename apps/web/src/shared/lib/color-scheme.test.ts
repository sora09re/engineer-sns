import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { setColorScheme, useColorScheme, watchColorScheme } from "./color-scheme";

const storageKey = "mantine-color-scheme-value";

const appliedColorScheme = () => {
	return document.documentElement.getAttribute("data-color-scheme");
};

const blockStorage = (method: "getItem" | "setItem") => {
	vi.spyOn(Storage.prototype, method).mockImplementation(() => {
		throw new DOMException("The operation is insecure.", "SecurityError");
	});
};

const emulateSystem = (initial: "light" | "dark") => {
	const media = Object.assign(new EventTarget(), {
		matches: initial === "dark",
		media: "(prefers-color-scheme: dark)",
	});
	vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
	return (next: "light" | "dark") => {
		media.matches = next === "dark";
		media.dispatchEvent(new Event("change"));
	};
};

afterEach(() => {
	vi.restoreAllMocks();
	setColorScheme("auto");
	window.localStorage.clear();
});

describe("watchColorScheme と setColorScheme", () => {
	it.each(["light", "dark"] as const)(
		"保存値がなければ、起動時に OS のテーマ（%s）を当てる",
		(system) => {
			emulateSystem(system);

			const stop = watchColorScheme();

			expect(appliedColorScheme()).toBe(system);
			stop();
		},
	);

	it.each([
		["light", "dark"],
		["dark", "light"],
	] as const)("保存値が %s なら、OS が %s でも保存値を当てる", (saved, system) => {
		window.localStorage.setItem(storageKey, saved);
		emulateSystem(system);

		const stop = watchColorScheme();

		expect(appliedColorScheme()).toBe(saved);
		stop();
	});

	it("保存値が知らない値なら、OS のテーマを当てる", () => {
		window.localStorage.setItem(storageKey, "sepia");
		emulateSystem("dark");

		const stop = watchColorScheme();

		expect(appliedColorScheme()).toBe("dark");
		stop();
	});

	it("システムを選んでいる間は、OS のテーマが変わるとその場で追従する", () => {
		const changeSystem = emulateSystem("light");
		const stop = watchColorScheme();

		changeSystem("dark");
		expect(appliedColorScheme()).toBe("dark");

		changeSystem("light");
		expect(appliedColorScheme()).toBe("light");
		stop();
	});

	it("ダークかライトを選んでいる間は、OS のテーマが変わっても選んだテーマのまま", () => {
		const changeSystem = emulateSystem("light");
		const stop = watchColorScheme();

		setColorScheme("dark");
		changeSystem("dark");
		changeSystem("light");

		expect(appliedColorScheme()).toBe("dark");
		stop();
	});

	it("選んだテーマをすぐ当てて保存し、システムに戻すと OS のテーマに戻って追従する", () => {
		const changeSystem = emulateSystem("dark");
		const stop = watchColorScheme();

		setColorScheme("light");
		expect(appliedColorScheme()).toBe("light");
		expect(window.localStorage.getItem(storageKey)).toBe("light");

		setColorScheme("auto");
		expect(appliedColorScheme()).toBe("dark");
		expect(window.localStorage.getItem(storageKey)).toBe("auto");

		changeSystem("light");
		expect(appliedColorScheme()).toBe("light");
		stop();
	});

	it("止めたあとは、OS のテーマが変わっても追従しない", () => {
		const changeSystem = emulateSystem("light");
		const stop = watchColorScheme();

		stop();
		changeSystem("dark");

		expect(appliedColorScheme()).toBe("light");
	});

	it("ストレージを読めなくても、起動時に OS のテーマを当てて追従する", () => {
		blockStorage("getItem");
		const changeSystem = emulateSystem("dark");

		const stop = watchColorScheme();
		expect(appliedColorScheme()).toBe("dark");

		changeSystem("light");
		expect(appliedColorScheme()).toBe("light");
		stop();
	});

	it("ストレージに書けなくても、選んだテーマを当て、OS のテーマが変わっても保つ", () => {
		blockStorage("getItem");
		blockStorage("setItem");
		const changeSystem = emulateSystem("light");
		const stop = watchColorScheme();

		setColorScheme("dark");
		expect(appliedColorScheme()).toBe("dark");

		changeSystem("light");
		expect(appliedColorScheme()).toBe("dark");
		stop();
	});
});

describe("useColorScheme", () => {
	it("ストレージを読み書きできなくても、選んだテーマを当てて画面に返す", () => {
		blockStorage("getItem");
		blockStorage("setItem");
		const { result } = renderHook(() => useColorScheme());
		expect(result.current).toBe("auto");

		act(() => setColorScheme("dark"));

		expect(result.current).toBe("dark");
		expect(appliedColorScheme()).toBe("dark");
	});

	it("書き込みだけ失敗しても、古い保存値でなく選んだテーマを返す", () => {
		window.localStorage.setItem(storageKey, "light");
		blockStorage("setItem");
		const { result } = renderHook(() => useColorScheme());

		act(() => setColorScheme("dark"));

		expect(result.current).toBe("dark");
	});
});
