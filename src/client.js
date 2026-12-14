import { ApolloClient, createHttpLink, InMemoryCache } from "@apollo/client";

export const getGraphqlUri = () => {
	const defaultUri = process.env.REACT_APP_GRAPHQL_SERVER_URL;
	if (typeof window !== "undefined") {
		if (
			window.location.hostname === "localhost" ||
			window.location.hostname === "127.0.0.1"
		) {
			return "http://localhost/api/";
		}
	}
	return defaultUri;
};

export const getMcpEndpointUri = () => {
	const gqlUri = getGraphqlUri() || "https://jiokkae.com/api/";
	const normalizedBase = gqlUri
		.replace(/\/index\.php$/i, "")
		.replace(/\/+$/, "");
	return `${normalizedBase}/mcp.php`;
};

const link = createHttpLink({
	uri: getGraphqlUri(),
	credentials: "include",
});

const client = new ApolloClient({
	cache: new InMemoryCache({
		typePolicies: {
			Weblink: {
				keyFields: ["id", "name"],
			},
			Message: {
				keyFields: ["id", "type"],
			},
			Writer: {
				keyFields: ["name", "type"],
			},
		},
	}),
	link,
});

export default client;
