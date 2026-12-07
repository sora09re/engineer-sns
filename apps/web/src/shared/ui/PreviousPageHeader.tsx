import { useGoBack } from "@/shared/lib";

import { IconArrowLeft } from "./icons";

export const PreviousPageHeader = () => {
	const goBack = useGoBack();

	return (
		<button
			type="button"
			class="flex w-full cursor-pointer items-center gap-3 border-b border-border p-4"
			onClick={goBack}
		>
			<IconArrowLeft size="1.5rem" />
			<span class="font-bold">戻る</span>
		</button>
	);
};
