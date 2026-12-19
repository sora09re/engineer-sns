import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { renderWithApp, server } from "@/shared/testing";

import { SearchPage } from "./SearchPage";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const wait = (ms: number) => {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
};

describe("SearchPage", () => {
	it("入力から 300ms 経つ前に外からキーワードが変わったら、入力した文字では検索しない", async () => {
		server.respond = () => Response.json({ items: [], nextCursor: null });
		const onKeywordChange = vi.fn();
		const page = (keyword: string) => {
			return (
				<SearchPage
					keyword={keyword}
					tab="post"
					onKeywordChange={onKeywordChange}
					onTabChange={() => {}}
				/>
			);
		};
		const { user, rerender } = renderWithApp(page("react"));

		await user.clear(screen.getByPlaceholderText("キーワード検索"));
		await user.type(screen.getByPlaceholderText("キーワード検索"), "vue");
		rerender(page(""));
		await wait(400);

		expect(onKeywordChange).not.toHaveBeenCalled();
		expect(screen.getByPlaceholderText("キーワード検索")).toHaveValue("");
	});

	it("入力が止まって 300ms 経つと、前後の空白を除いたキーワードを渡す", async () => {
		const onKeywordChange = vi.fn();
		const { user } = renderWithApp(
			<SearchPage keyword="" tab="post" onKeywordChange={onKeywordChange} onTabChange={() => {}} />,
		);

		await user.type(screen.getByPlaceholderText("キーワード検索"), " vue ");
		await wait(400);

		expect(onKeywordChange).toHaveBeenCalledExactlyOnceWith("vue");
	});
});
