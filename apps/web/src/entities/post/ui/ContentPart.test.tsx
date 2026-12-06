import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { ContentPart } from "./ContentPart";

describe("ContentPart", () => {
	it("本文の改行をそのまま改行として見せる", () => {
		render(
			<MantineProvider>
				<ContentPart part={{ type: "text", content: "一行目\n二行目", offset: 0 }} />
			</MantineProvider>,
		);

		expect(screen.getByText(/一行目/)).toHaveStyle({ whiteSpace: "pre-wrap" });
	});

	it("言語の指定がないコードは、色分けせずにそのまま見せる", () => {
		render(
			<MantineProvider>
				<ContentPart
					part={{ type: "code", content: "<div>{{ name }}</div>", language: null, offset: 0 }}
				/>
			</MantineProvider>,
		);

		expect(screen.getByText("<div>{{ name }}</div>")).toBeInTheDocument();
	});

	it("コードブロックの先頭行のインデントを保ち、前後の空行だけを取り除いて表示とコピーに使う", async () => {
		const user = userEvent.setup();
		const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);

		const { container } = render(
			<MantineProvider>
				<ContentPart
					part={{
						type: "code",
						content: "\n  if (x) {\n    y();\n  }\n",
						language: "js",
						offset: 0,
					}}
				/>
			</MantineProvider>,
		);

		const expected = "  if (x) {\n    y();\n  }";
		expect(container.querySelector("code")?.textContent).toBe(expected);

		await user.click(screen.getByRole("button"));
		expect(writeText).toHaveBeenCalledWith(expected);
	});

	it("登録済み言語のエイリアス（js など）でもシンタックスハイライトされる", () => {
		render(
			<MantineProvider>
				<ContentPart part={{ type: "code", content: "const x = 1;", language: "js", offset: 0 }} />
			</MantineProvider>,
		);

		const keyword = screen.getByText("const");
		expect(keyword.tagName).toBe("SPAN");
		expect(keyword.getAttribute("style")).toContain("color:");
	});

	it("未登録の言語が指定されても落ちずにコードを表示する", () => {
		const { container } = render(
			<MantineProvider>
				<ContentPart
					part={{ type: "code", content: "echo hello", language: "unknown-lang", offset: 0 }}
				/>
			</MantineProvider>,
		);

		expect(container.querySelector("code")?.textContent).toBe("echo hello");
	});
});
