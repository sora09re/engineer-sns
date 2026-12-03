import { Box, Text } from "@mantine/core";
import SyntaxHighlighter from "react-syntax-highlighter";
import { monokaiSublime } from "react-syntax-highlighter/dist/cjs/styles/hljs";

import { CopyButton } from "@/shared/ui";

import type { ParsedContent } from "../lib/parseContent";

type ContentPartProps = {
	part: ParsedContent;
};

export const ContentPart: React.FC<ContentPartProps> = ({ part }) => {
	const value = part.content.trim();

	if (part.type === "code") {
		return (
			<Box style={{ cursor: "auto", position: "relative" }}>
				<Box style={{ position: "absolute", right: 10, top: 10 }}>
					<CopyButton value={value} />
				</Box>
				<SyntaxHighlighter
					language={part.language || "htmlbars"}
					style={monokaiSublime}
					onClick={(event: React.MouseEvent) => {
						event.stopPropagation();
					}}
				>
					{value}
				</SyntaxHighlighter>
			</Box>
		);
	}

	return <Text style={{ whiteSpace: "pre-wrap" }}>{value}</Text>;
};
