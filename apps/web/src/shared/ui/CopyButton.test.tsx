import { fireEvent, render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { CopyButton } from "./CopyButton";

const click = async () => {
	fireEvent.click(screen.getByRole("button"));
	await Promise.resolve();
	flush();
};

const advance = (ms: number) => {
	vi.advanceTimersByTime(ms);
	flush();
};

describe("CopyButton", () => {
	beforeEach(() => {
		userEvent.setup();
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it("コピーすると 2 秒だけ Copied を見せる", async () => {
		const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
		render(() => <CopyButton value="npm i" />);

		await click();

		expect(writeText).toHaveBeenCalledWith("npm i");
		expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
		advance(2000);
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});

	it("続けてコピーすると、2 秒を数え直す", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
		render(() => <CopyButton value="npm i" />);

		await click();
		advance(1500);
		await click();
		advance(1500);

		expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
		advance(500);
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});

	it("書き込めなければ、失敗を見せる", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
		render(() => <CopyButton value="npm i" />);

		await click();

		expect(screen.getByRole("button", { name: "Copy failed" })).toBeInTheDocument();
		advance(2000);
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});
});
