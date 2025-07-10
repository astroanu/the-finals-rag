export type CrawlRequest = {
    apiEndpoint: string
    dest_prefix: string
    title?: string
}

export type Category = {
    pagesCount: number
    title: string
}

export type CategoryMember = {
    id: number
    title: string
}
