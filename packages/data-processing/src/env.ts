export function getEnvVar(varName: string): string {
    if (!process.env[varName]) throw Error(`env variable ${varName} is not defined`)

    return process.env[varName] as string
}
