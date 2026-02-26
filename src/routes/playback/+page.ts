export const ssr = false;

import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const demo = url.searchParams.get('demo') === 'true';
	return { demo };
};
