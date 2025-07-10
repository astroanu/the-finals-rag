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

export type WCategoryMember = {
    pageid: number
    ns: number
    title: string
}
