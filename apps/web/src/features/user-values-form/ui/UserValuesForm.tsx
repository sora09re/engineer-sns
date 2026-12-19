import { useEffect, useState } from "react";

import { BIO_MAX_LENGTH, findUserValuesError, parseProfileImage } from "@engineer-sns/shared/rules";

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

const usePreviewUrl = (imageFile: File | null) => {
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	useEffect(() => {
		if (!imageFile) {
			setPreviewUrl(null);
			return;
		}
		const url = URL.createObjectURL(imageFile);
		setPreviewUrl(url);
		return () => {
			URL.revokeObjectURL(url);
		};
	}, [imageFile]);
	return previewUrl;
};

export const UserValuesForm = ({
	initialValues,
	withEmail,
	submitLabel,
	isSubmitting,
	onSubmit,
}: UserValuesFormProps) => {
	const [values, setValues] = useState<UserValues>(initialValues);
	const [touched, setTouched] = useState<ReadonlySet<TextField>>(new Set());
	const [imageFile, setImageFile] = useState<File | null>(null);
	const [imageError, setImageError] = useState<string | null>(null);
	const previewUrl = usePreviewUrl(imageFile);
	const valuesError = findUserValuesError(values);
	const touchedError = findUserValuesError(
		Object.fromEntries([...touched].map((field) => [field, values[field]])),
	);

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
			value: values[field] ?? "",
			onBlur: () => {
				touch(field);
			},
			onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
				if (valuesError === null && !isSubmitting) {
					onSubmit({ imageFile, values });
				}
			}}
			onKeyDown={(event) => {
				if (
					event.key === "Enter" &&
					!event.nativeEvent.isComposing &&
					event.target instanceof HTMLInputElement
				) {
					setTouched(new Set(textFields));
				}
			}}
		>
			<div className="flex justify-center">
				<ImageUpload onSelect={selectImage} imageUrl={previewUrl || values.profileImageUrl} />
			</div>
			{imageError && (
				<p role="alert" className="mt-1.5 text-center text-sm text-danger">
					{imageError}
				</p>
			)}
			<div className="mt-[5px] flex flex-col gap-[21px]">
				<TextInput label="名前" placeholder="Your name" withAsterisk {...bind("name")} />
				<TextInput
					label="ユーザーネーム"
					placeholder="Your username"
					withAsterisk
					{...bind("username")}
				/>
				{withEmail && (
					<TextInput
						label="メールアドレス"
						placeholder="Your email"
						withAsterisk
						{...bind("email")}
					/>
				)}
				<Textarea
					label="自己紹介"
					placeholder="Your bio"
					maxLength={BIO_MAX_LENGTH}
					{...bind("bio")}
				/>
				<TextInput label="場所" placeholder="Your location" {...bind("location")} />
				<TextInput label="ウェブサイト" placeholder="Your website" {...bind("website")} />
			</div>
			{touchedError && (
				<p role="alert" className="mt-[15px] text-sm text-danger">
					{touchedError}
				</p>
			)}
			<div className="mt-[15px] flex justify-end">
				<Button type="submit" loading={isSubmitting} disabled={valuesError !== null}>
					{submitLabel}
				</Button>
			</div>
		</form>
	);
};
