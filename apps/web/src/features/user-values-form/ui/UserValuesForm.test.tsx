import { fireEvent, render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vite-plus/test";

import type { UserValues } from "@/shared/api";

import { UserValuesForm } from "./UserValuesForm";

const { createObjectURL, revokeObjectURL } = URL;

beforeAll(() => {
	URL.createObjectURL = () => "blob:preview";
	URL.revokeObjectURL = () => {};
});

afterAll(() => {
	URL.createObjectURL = createObjectURL;
	URL.revokeObjectURL = revokeObjectURL;
});

const blank: UserValues = {
	bio: null,
	email: "new@example.com",
	location: null,
	name: "新規 太郎",
	profileImageUrl: null,
	username: "",
	website: null,
};

const setup = (
	props: { initialValues?: UserValues; withEmail?: boolean; applyAccept?: boolean } = {},
) => {
	const onSubmit = vi.fn();
	render(() => (
		<UserValuesForm
			initialValues={props.initialValues ?? blank}
			withEmail={props.withEmail ?? true}
			submitLabel="送信"
			isSubmitting={false}
			onSubmit={onSubmit}
		/>
	));
	return {
		onSubmit,
		submit: screen.getByRole("button", { name: "送信" }),
		user: userEvent.setup({ applyAccept: props.applyAccept ?? true }),
	};
};

describe("UserValuesForm", () => {
	it("ルールを満たさない間は送信できず、理由は欄に触れてから表示し、満たすと送信できる", async () => {
		const { onSubmit, submit, user } = setup();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		expect(submit).toBeDisabled();

		await user.click(screen.getByLabelText(/ユーザーネーム/));
		await user.tab();
		expect(screen.getByRole("alert")).toHaveTextContent("ユーザーネームを入力してください。");

		await user.type(screen.getByLabelText(/ユーザーネーム/), "taro");
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		expect(submit).toBeEnabled();

		await user.click(submit);
		expect(onSubmit).toHaveBeenCalledWith({
			imageFile: null,
			values: { ...blank, username: "taro" },
		});
	});

	it("触れていない欄の理由は、ほかの欄を直しているあいだは出さない", async () => {
		const { user } = setup();
		await user.type(screen.getByLabelText(/^名前/), "次郎");
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("Enter で送ろうとしたら、ルールを満たさない理由を出して送信しない", async () => {
		const { onSubmit, user } = setup();
		await user.type(screen.getByLabelText(/^名前/), "{Enter}");
		expect(onSubmit).not.toHaveBeenCalled();
		expect(screen.getByRole("alert")).toHaveTextContent("ユーザーネームを入力してください。");
	});

	it("IME の変換を確定する Enter では、触れていない欄の理由を出さない", () => {
		setup();
		fireEvent.keyDown(screen.getByLabelText(/^名前/), { key: "Enter", isComposing: true });
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("メールアドレスの欄を出さないときは、初期値のメールアドレスをそのまま送る", async () => {
		const { onSubmit, submit, user } = setup({
			initialValues: { ...blank, username: "taro" },
			withEmail: false,
		});
		expect(screen.queryByLabelText(/メールアドレス/)).not.toBeInTheDocument();

		await user.clear(screen.getByLabelText(/場所/));
		await user.type(screen.getByLabelText(/場所/), "Fukuoka");
		await user.click(submit);
		expect(onSubmit).toHaveBeenCalledWith({
			imageFile: null,
			values: { ...blank, username: "taro", location: "Fukuoka" },
		});
	});

	it("ウェブサイトが http(s) の URL でなければ、理由を出して送信しない", async () => {
		const { onSubmit, submit, user } = setup({ initialValues: { ...blank, username: "taro" } });

		await user.type(screen.getByLabelText(/ウェブサイト/), "example.com");
		expect(screen.getByRole("alert")).toHaveTextContent(
			"ウェブサイトは http:// か https:// で始まる URL を入力してください。",
		);
		expect(submit).toBeDisabled();

		await user.clear(screen.getByLabelText(/ウェブサイト/));
		await user.type(screen.getByLabelText(/ウェブサイト/), "https://example.com");
		await user.click(submit);
		expect(onSubmit).toHaveBeenCalledWith({
			imageFile: null,
			values: { ...blank, username: "taro", website: "https://example.com" },
		});
	});

	it("自己紹介はルールの文字数より長く入力できない", () => {
		setup();
		expect(screen.getByLabelText(/自己紹介/)).toHaveAttribute("maxLength", "160");
	});

	it("選んだ画像をプレビューし、送信に含める", async () => {
		const { onSubmit, user } = setup({ initialValues: { ...blank, username: "taro" } });
		const file = new File(["png"], "avatar.png", { type: "image/png" });

		await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file);
		expect(await screen.findByRole("img", { name: "Profile image" })).toHaveAttribute(
			"src",
			"blob:preview",
		);

		await user.click(screen.getByRole("button", { name: "送信" }));
		expect(onSubmit).toHaveBeenCalledWith({
			imageFile: file,
			values: { ...blank, username: "taro" },
		});
	});

	it("大きすぎる画像を選ぶと理由を出し、送信に含めない", async () => {
		const { onSubmit, user } = setup({ initialValues: { ...blank, username: "taro" } });
		const file = new File([new Uint8Array(3 * 1024 * 1024 + 1)], "big.png", { type: "image/png" });

		await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file);
		expect(await screen.findByRole("alert")).toHaveTextContent("画像は3MBまでです。");

		await user.click(screen.getByRole("button", { name: "送信" }));
		expect(onSubmit).toHaveBeenCalledWith({
			imageFile: null,
			values: { ...blank, username: "taro" },
		});
	});

	it("画像でないファイルを選ぶと理由を出す", async () => {
		const { user } = setup({ initialValues: { ...blank, username: "taro" }, applyAccept: false });
		const file = new File(["text"], "note.txt", { type: "text/plain" });

		await user.upload(document.querySelector<HTMLInputElement>('input[type="file"]')!, file);
		expect(await screen.findByRole("alert")).toHaveTextContent("対応していない画像形式です。");
	});
});
