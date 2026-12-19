import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { setColorScheme, useColorScheme, watchColorScheme } from "./color-scheme";

const appliedColorScheme = () => {
	return document.documentElement.getAttribute("data-color-scheme");
};

const blockStorage = (method: "getItem" | "setItem") => {
	vi.spyOn(Storage.prototype, method).mockImplementation(() => {
		throw new DOMException("The operation is insecure.", "SecurityError");
	});
};

afterEach(() => {
	vi.restoreAllMocks();
	setColorScheme("auto");
	window.localStorage.clear();
});

describe("color-scheme", () => {
	it("ストレージを読めなくても、起動時にシステムのテーマを当てる", () => {
		blockStorage("getItem");

		const stop = watchColorScheme();

		expect(appliedColorScheme()).toBe("light");
		stop();
	});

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
		window.localStorage.setItem("mantine-color-scheme-value", "light");
		blockStorage("setItem");
		const { result } = renderHook(() => useColorScheme());

		act(() => setColorScheme("dark"));

		expect(result.current).toBe("dark");
	});
});
