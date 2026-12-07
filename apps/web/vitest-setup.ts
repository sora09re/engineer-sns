import "@testing-library/jest-dom/vitest";
import { vi } from "vite-plus/test";

const forbidden = (name: string, instead: string) => {
	return new Proxy(
		{},
		{
			get: (_, property) => {
				if (property === "then") {
					return undefined;
				}
				const error = new Error(`テストから ${name} を使わない。${instead}`);
				queueMicrotask(() => {
					throw error;
				});
				throw error;
			},
		},
	);
};

vi.mock("@/shared/api/http", () => {
	return {
		api: forbidden(
			"shared/api/http.ts の api",
			'テストで vi.mock("@/shared/api/http", () => import("@/shared/testing")) とし、偽のサーバーにつなぐ。',
		),
	};
});

vi.mock("@/shared/api/supabase", () => {
	return { supabase: forbidden("shared/api/supabase.ts の supabase", "") };
});

if (typeof window !== "undefined") {
	window.matchMedia ??= (query: string) => {
		return {
			matches: false,
			media: query,
			onchange: null,
			addEventListener: () => {},
			removeEventListener: () => {},
			addListener: () => {},
			removeListener: () => {},
			dispatchEvent: () => false,
		};
	};
	window.ResizeObserver ??= class {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
	if (!("fonts" in document)) {
		Object.defineProperty(document, "fonts", {
			value: { addEventListener: () => {}, removeEventListener: () => {} },
		});
	}
}

if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
	HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
		this.open = true;
	};
	HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
		this.open = false;
		this.dispatchEvent(new Event("close"));
	};
}
