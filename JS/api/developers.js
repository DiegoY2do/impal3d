import { leerJson } from './cliente.js';

export const DEVELOPERS_FILE = 'data/developers.json';

export async function loadDevelopers() {
    try {
        const data = await leerJson(DEVELOPERS_FILE);
        return Array.isArray(data) ? data : (data?.developers ?? []);
    } catch {
        return [];
    }
}