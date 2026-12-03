import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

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
});
