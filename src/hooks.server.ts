import { dev } from '$app/env'
import type { Handle } from '@sveltejs/kit/hooks'

const ANALYTICS_SCRIPT =
	'<script defer src="/_vercel/insights/script.js" data-disable-auto-track="1"></script>'

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%noph.analytics%', dev ? '' : ANALYTICS_SCRIPT),
	})
