const { addonBuilder } = require('stremio-addon-sdk');
const axios = require('axios');
const express = require('express');

const ALLDEBRID_API_KEY = process.env.ALLDEBRID_TOKEN; // ← Lo pones en Render
const MIN_QUALITY = 720;

const manifest = {
    id: 'org.jdr.alldebrid.castellano',
    version: '1.0.0',
    name: 'Películas y Series [Castellano + AllDebrid]',
    description: 'Stremio Addon: Películas y series en castellano, calidad mínima 720p, usando AllDebrid',
    types: ['movie', 'series'],
    catalogs: [],
    resources: ['stream'],
    idPrefixes: ['tt']
};

const builder = new addonBuilder(manifest);

builder.defineStreamHandler(async ({ type, id }) => {
    try {
        const imdbId = id.replace('tt', '');
        const query = `imdb:${imdbId}`;
        const torrents = await searchTorrents(query);

        const filtered = torrents.filter(t => {
            const title = t.filename.toLowerCase();
            const isSpanish = title.includes('castellano') || title.includes('[es]');
            const isHD = /720p|1080p|bluray|brrip/.test(title);
            return isSpanish && isHD;
        });

        const streams = await Promise.all(filtered.map(async t => {
            const resp = await axios.get(`https://api.alldebrid.com/v4/magnet/instant?agent=stremio&apikey=${ALLDEBRID_API_KEY}&magnets[]=${encodeURIComponent(t.magnet)}`);
            const isInstant = resp.data.data.magnets[0]?.instant;

            if (isInstant) {
                return {
                    name: `🎬 ${t.filename}`,
                    title: t.filename,
                    url: t.magnet
                };
            }
            return null;
        }));

        return { streams: streams.filter(Boolean) };
    } catch (e) {
        console.error(e);
        return { streams: [] };
    }
});

async function searchTorrents(query) {
    // Simulado: en producción usarías una API como YTS, RARBG, o un scraper
    return [
        {
            filename: "Película Ejemplo (2022) [Castellano] [1080p].mkv",
            magnet: "magnet:?xt=urn:btih:EXAMPLE1234567890"
        }
    ];
}

const app = express();
app.use((req, res) => res.redirect(`stremio://${manifest.id}/manifest.json`));
app.listen(7000, () => console.log('Add-on running on http://localhost:7000'));

module.exports = builder.getInterface();