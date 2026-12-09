function compilePattern(pattern) {
    const source = pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)');
    return new RegExp(`^${source}$`);
}

export function createRoute(method, pattern, handler) {
    return { method, pattern, regex: compilePattern(pattern), handler };
}

function matchRoute(route, method, path) {
    if (route.method !== method) return null;
    const match = route.regex.exec(path);
    return match && { handler: route.handler, params: { ...match.groups } };
}

export function findRoute(routes, { url, method }) {
    const path = url.split('?')[0];
    return routes.map((route) => matchRoute(route, method, path)).find(Boolean);
}
