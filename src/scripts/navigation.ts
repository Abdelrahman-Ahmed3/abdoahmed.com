interface SectionPosition {
	id: string;
	top: number;
}

/** Choose by document position, not by the order of links in the navigation. */
export function activeSection(
	sections: SectionPosition[],
	activationLine: number,
	atBottom: boolean,
): string | undefined {
	const ordered = [...sections].sort((a, b) => a.top - b.top);
	if (atBottom) return ordered.at(-1)?.id;
	return ordered.filter((section) => section.top <= activationLine).at(-1)?.id;
}
