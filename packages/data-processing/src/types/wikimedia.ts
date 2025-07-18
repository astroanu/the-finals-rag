export type CategoriesResponse = {
    query: {
        allcategories: WCategory[]
    }
}

export type WCategory = {
    pages: number
    subcats: number
    '*': string
}

export type CategoryMembersResponse = {
    query: {
        categorymembers: WCategoryMember[]
    }
}

export type WParseResponse = {
    parse: {
        title: string
        pageid: number
        text: {
            '*': string
        }
    }
}

export type WCategoryMember = {
    pageid: number
    ns: number
    title: string
}
