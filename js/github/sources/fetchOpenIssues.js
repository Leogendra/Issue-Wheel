/** Fetches the open issues GitHub lists for `filter` ("created", "assigned", "all", ...), across every repository the user can access. */
export async function fetchOpenIssues(client, filter) {
	const items = await client.getAllPages("/issues", { filter, state: "open" });
	// The /issues endpoint also returns pull requests: they carry a "pull_request" field.
	return items
		.filter((item) => item.pull_request === undefined)
		.map((item) => ({
			number: item.number,
			title: item.title,
			repositoryName: item.repository.full_name,
			url: item.html_url,
			createdAt: Date.parse(item.created_at),
			labels: item.labels.map(({ name, color }) => ({ name: name.toLowerCase(), color: `#${color}` })),
		}));
}
