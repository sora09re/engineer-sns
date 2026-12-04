import { Center } from "@mantine/core";
import type { ReactNode } from "react";

export const FullScreenCenter = ({ children }: { children: ReactNode }) => {
	return <Center h="100vh">{children}</Center>;
};
