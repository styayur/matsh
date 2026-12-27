import {catalog} from '@/library/library';
export const prerender=true;
export const GET=()=>Response.json(catalog);
