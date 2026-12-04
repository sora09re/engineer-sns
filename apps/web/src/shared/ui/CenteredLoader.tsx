import { Loader } from "@mantine/core";
import { FullScreenCenter } from "./FullScreenCenter";

export const CenteredLoader = () => {
	return (
		<FullScreenCenter>
			<Loader />
		</FullScreenCenter>
	);
};
