import {
	type InputHTMLAttributes,
	type ReactNode,
	type TextareaHTMLAttributes,
	useId,
} from "react";

const control =
	"block w-full rounded-sm border border-input-border bg-surface px-3 dark:bg-dark-6 text-sm text-text outline-none placeholder:text-input-placeholder focus:border-primary";

interface FieldProps {
	label?: string;
	withAsterisk?: boolean;
}

const Label = ({ id, label, withAsterisk }: FieldProps & { id: string }) => {
	if (!label) {
		return null;
	}
	return (
		<label htmlFor={id} className="mb-0.5 block text-sm leading-[1.55] font-medium text-label">
			{label}
			{withAsterisk && (
				<span className="ml-1 text-danger" aria-hidden>
					*
				</span>
			)}
		</label>
	);
};

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement>, FieldProps {
	leftSection?: ReactNode;
}

export const TextInput = ({
	label,
	withAsterisk,
	leftSection,
	className = "",
	...props
}: TextInputProps) => {
	const id = useId();
	return (
		<div>
			<Label id={id} label={label} withAsterisk={withAsterisk} />
			<div className="relative">
				{leftSection && (
					<span className="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-gray-5">
						{leftSection}
					</span>
				)}
				<input
					id={id}
					aria-required={withAsterisk || undefined}
					className={`${control} h-9 ${leftSection ? "pl-9" : ""} ${className}`}
					{...props}
				/>
			</div>
		</div>
	);
};

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {
	autosize?: boolean;
}

export const Textarea = ({
	label,
	withAsterisk,
	autosize = false,
	className = "",
	...props
}: TextareaProps) => {
	const id = useId();
	return (
		<div>
			<Label id={id} label={label} withAsterisk={withAsterisk} />
			<textarea
				id={id}
				aria-required={withAsterisk || undefined}
				className={`${control} min-h-15 resize-none py-[7px] leading-[1.55] ${autosize ? "field-sizing-content" : ""} ${className}`}
				{...props}
			/>
		</div>
	);
};
