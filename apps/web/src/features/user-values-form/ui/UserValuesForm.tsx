import { BIO_MAX_LENGTH, findUserValuesError, parseProfileImage } from "@engineer-sns/shared/rules";
import { createMemo, createSignal, onCleanup, Show } from "solid-js";

import type { UserValues } from "@/shared/api";
import { Button, Textarea, TextInput } from "@/shared/ui";

import type { UserValuesSubmission } from "../api/submission";
import { ImageUpload } from "./ImageUpload";

interface UserValuesFormProps {
	initialValues: UserValues;
	withEmail: boolean;
	submitLabel: string;
	isSubmitting: boolean;
	onSubmit: (submission: UserValuesSubmission) => void;
}

type TextField = Exclude<keyof UserValues, "profileImageUrl">;

const textFields: readonly TextField[] = [
	"name",
	"username",
	"email",
	"bio",
	"location",
	"website",
];

export const UserValuesForm = (props: UserValuesFormProps) => {
	const [values, setValues] = createSignal<UserValues>(() => ({ ...props.initialValues }));
	const [touched, setTouched] = createSignal<ReadonlySet<TextField>>(new Set());
	const [imageFile, setImageFile] = createSignal<File | null>(null);
	const [imageError, setImageError] = createSignal<string | null>(null);
	const previewUrl = createMemo(() => {
		const file = imageFile();
		if (!file) {
			return null;
		}
		const url = URL.createObjectURL(file);
		onCleanup(() => URL.revokeObjectURL(url));
		return url;
	});
	const valuesError = () => findUserValuesError(values());
	const touchedError = () => {
		const current = values();
		return findUserValuesError(
			Object.fromEntries([...touched()].map((field) => [field, current[field]])),
		);
	};

	const touch = (field: TextField) => {
		setTouched((prev) => {
			return prev.has(field) ? prev : new Set([...prev, field]);
		});
	};

	const selectImage = (file: File) => {
		const image = parseProfileImage({ contentType: file.type, size: file.size });
		if (!image.ok) {
			setImageError(image.error);
			return;
		}
		setImageError(null);
		setImageFile(file);
	};

	const bind = (field: TextField) => {
		return {
			get value() {
				return values()[field] ?? "";
			},
			onBlur: () => {
				touch(field);
			},
			onInput: (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
				const value = event.currentTarget.value;
				touch(field);
				setValues((prev) => {
					return { ...prev, [field]: value };
				});
			},
		};
	};

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				if (valuesError() === null && !props.isSubmitting) {
					props.onSubmit({ imageFile: imageFile(), values: values() });
				}
			}}
			onKeyDown={(event) => {
				if (
					event.key === "Enter" &&
					!event.isComposing &&
					event.target instanceof HTMLInputElement
				) {
					setTouched(new Set(textFields));
				}
			}}
		>
			<div class="flex justify-center">
				<ImageUpload onSelect={selectImage} imageUrl={previewUrl() || values().profileImageUrl} />
			</div>
			<Show when={imageError()}>
				<p role="alert" class="mt-1.5 text-center text-sm text-danger">
					{imageError()}
				</p>
			</Show>
			<div class="mt-[5px] flex flex-col gap-[21px]">
				<TextInput label="名前" placeholder="Your name" withAsterisk {...bind("name")} />
				<TextInput
					label="ユーザーネーム"
					placeholder="Your username"
					withAsterisk
					{...bind("username")}
				/>
				<Show when={props.withEmail}>
					<TextInput
						label="メールアドレス"
						placeholder="Your email"
						withAsterisk
						{...bind("email")}
					/>
				</Show>
				<Textarea
					label="自己紹介"
					placeholder="Your bio"
					maxlength={BIO_MAX_LENGTH}
					{...bind("bio")}
				/>
				<TextInput label="場所" placeholder="Your location" {...bind("location")} />
				<TextInput label="ウェブサイト" placeholder="Your website" {...bind("website")} />
			</div>
			<Show when={touchedError()}>
				<p role="alert" class="mt-[15px] text-sm text-danger">
					{touchedError()}
				</p>
			</Show>
			<div class="mt-[15px] flex justify-end">
				<Button type="submit" loading={props.isSubmitting} disabled={valuesError() !== null}>
					{props.submitLabel}
				</Button>
			</div>
		</form>
	);
};
