import {pages,type BookPage} from '@/lib/book';
import {sourceHTML} from '@/lib/book-render';
import {documentFor,juliaBook} from '@/mathesis/document';
export function getStaticPaths(){return pages.map(page=>({params:{slug:page.slug},props:{page}}))}
export function GET({props:{page}}:{props:{page:BookPage}}){
 return Response.json(documentFor({...juliaBook,read:sourceHTML},page));
}
