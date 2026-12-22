// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	interface Window {
		va?: (
			...params:
				| ['pageview', { route: string; path: string }]
				| ['beforeSend', (event: { url: string }) => { url: string }]
		) => void
		vaq?: unknown[][]
	}
}

export {}
