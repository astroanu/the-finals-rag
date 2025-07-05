/**
 * Converts a string to camel case
 * @param str
 * @returns
 */
export const toCamelCase = (str: string) => {
    return str
        .split(' ')
        .map((e, i) => {
            return i ? e.charAt(0).toUpperCase() + e.slice(1).toLowerCase() : e.toLowerCase()
        })
        .join('')
}

/**
 * Extracts the main domain from a given subdomain
 *
 * @param subDomain
 * @returns
 */
export function getDomainFromSubdomain(subDomain: string) {
    const parts = subDomain.split('.')

    return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`
}
