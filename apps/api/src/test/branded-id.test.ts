import { describe, expect, test } from "vite-plus/test";
import { z } from "zod";

import { isAccountId } from "../domain/account";
import { isPostId } from "../domain/post";
import { isUserId } from "../domain/user";

const samples: unknown[] = [
	"00000000-0000-0000-0000-000000000000",
	"0b6a3f8e-2c1d-4e5f-9a7b-1c2d3e4f5a6b",
	"0B6A3F8E-2C1D-4E5F-9A7B-1C2D3E4F5A6B",
	"0b6a3f8e-2c1d-ze5f-9a7b-1c2d3e4f5a6b",
	"0b6a3f8e2c1d4e5f9a7b1c2d3e4f5a6b",
	"{0b6a3f8e-2c1d-4e5f-9a7b-1c2d3e4f5a6b}",
	" 0b6a3f8e-2c1d-4e5f-9a7b-1c2d3e4f5a6b",
	"0b6a3f8e-2c1d-4e5f-9a7b-1c2d3e4f5a6b\n",
	"not-a-uuid",
	"",
	undefined,
	null,
	42,
];

describe("ID の境界での検査", () => {
	test.each([
		["isAccountId", isAccountId],
		["isUserId", isUserId],
		["isPostId", isPostId],
	] as const)("%s は z.guid() と同じ値を受け付ける", (_, isId) => {
		expect(samples.map(isId)).toEqual(samples.map((value) => z.guid().safeParse(value).success));
	});
});
