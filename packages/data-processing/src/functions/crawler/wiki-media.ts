import axios from 'axios'
import {
    CategoriesResponse,
    CategoryMembersResponse,
    WCategory,
    WCategoryMember,
    WParseResponse,
} from '../../types/wikimedia'
import { Category, CategoryMember } from '../../types/crawler'

export class WikiMediaApiClient {
    public async getAllCategories(): Promise<Category[]> {
        const result = await this.request({
            action: 'query',
            list: 'allcategories',
            acprop: 'size',
            aclimit: '500',
        })

        const data = result.data as CategoriesResponse

        return data.query.allcategories.filter(this.categoriesFilter).map((cat) => {
            return {
                pagesCount: cat.pages,
                title: cat['*'],
            }
        })
    }

    private categoriesFilter(cat: WCategory) {
        return !cat['*'].startsWith('Templates') && cat.pages > 0
    }

    public async getAllMembers(): Promise<CategoryMember[]> {
        const categories = await this.getAllCategories()

        const output: CategoryMember[] = []

        for (const category of categories) {
            const result = await this.request({
                action: 'query',
                list: 'categorymembers',
                cmtitle: `Category:${category.title}`,
                aclimit: '500',
            })

            const data = result.data as CategoryMembersResponse

            const members = data.query.categorymembers.filter(this.membersFilter).map((mem) => {
                return {
                    id: mem.pageid,
                    title: mem.title,
                }
            })

            output.push(...members)
        }

        return output
    }

    private membersFilter(mem: WCategoryMember) {
        return (
            !mem.title.startsWith('Template:') &&
            !mem.title.startsWith('Category:') &&
            !mem.title.startsWith('File:') &&
            !mem.title.startsWith('User:')
        )
    }

    public async getPageContent(title: string) {
        const baseUrl = new URL(this.apiEndpoint).host

        return axios
            .get(`https://${baseUrl}/wiki/${title}`, {
                params: {
                    action: 'raw',
                },
            })
            .then((result) => result.data)
    }

    public async getPageContentAsHtml(title: string) {
        const content = await this.request({
            action: 'parse',
            page: title,
            prop: 'text',
        }).then((result) => result.data as WParseResponse)

        return content.parse.text['*']
            .replaceAll('\u003C', '<')
            .replaceAll('\u003E', '>')
            .replaceAll('\"', '"')
            .replaceAll('\n', '')
    }

    private request(params: object) {
        return axios.get(this.apiEndpoint, {
            params: {
                format: 'json',
                ...params,
            },
        })
    }

    constructor(private apiEndpoint: string) {}
}

/**
 * get categories
 * 
 * https://www.thefinals.wiki/w/api.php?action=query&list=allcategories&acprop=size&aclimit=500&format=json
 * https://the-finals.fandom.com/api.php?action=query&list=allcategories&acprop=size&aclimit=500&format=json
 * 
 *  * get pages for category
 * 
 * https://www.thefinals.wiki/w/api.php?action=query&list=categorymembers&cmtitle=Category:Events&cmlimit=500&format=json 
 * https://the-finals.fandom.com/api.php?action=query&list=categorymembers&cmtitle=Category:Gamemodes&cmlimit=500&format=json
 *
 *  * get content
 * 
 * https://www.thefinals.wiki/w/api.php?format=json&action=query&prop=extracts&titles=Cash_Box&redirects=true
 * https://the-finals.fandom.com/wiki/AKM?action=raw
 * https://www.thefinals.wiki/wiki/Vault?action=raw
 * 
 *  get images
 * 
 * https://www.thefinals.wiki/w/api.php?action=query&generator=images&prop=imageinfo&iiprop=url&format=json&titles=Cash_Box
 * 
 * get image url
 * 
 * https://www.thefinals.wiki/w/api.php?action=query&titles=File:Cash%20Box.png&prop=imageinfo&iilimit=50&iiprop=timestamp|user|url&format=json
 * 


 */
