import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { CopyButton } from "./CopyButton";

const click = async () => {
	await act(async () => {
		fireEvent.click(screen.getByRole("button"));
	});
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
		render(<CopyButton value="npm i" />);

		await click();

		expect(writeText).toHaveBeenCalledWith("npm i");
		expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(2000);
		});
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});

	it("続けてコピーすると、2 秒を数え直す", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
		render(<CopyButton value="npm i" />);

		await click();
		act(() => {
			vi.advanceTimersByTime(1500);
		});
		await click();
		act(() => {
			vi.advanceTimersByTime(1500);
		});

		expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(500);
		});
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});

	it("書き込めなければ、失敗を見せる", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
		render(<CopyButton value="npm i" />);

		await click();

		expect(screen.getByRole("button", { name: "Copy failed" })).toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(2000);
		});
		expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
	});
});
