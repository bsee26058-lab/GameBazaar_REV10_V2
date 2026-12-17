import H from './hashes.json';
// Sample data for the prototype. Prices are stored in PKR (base currency).
const mk = (id, title, publisher, developer, release, genres, price, disc, rating, art, extra = {}) => ({
  id, title, publisher, developer, release, genres, price, disc, rating, art,
  listed: true, featured: false, hero: false, lowEnd: false, local: false,
  desc: '', tagline: '', specs: null, ...extra,
});

const BIG = { cpu: 'Intel Core i5-8400 / Ryzen 5 2600', ram: '16 GB', gpu: 'GTX 1060 6 GB', disk: '90 GB' };
const MID = { cpu: 'Intel Core i5-6600 / Ryzen 5 1500X', ram: '8 GB', gpu: 'GTX 960 4 GB', disk: '50 GB' };
const LOW = { cpu: 'Intel Core i3 2nd gen / Pentium', ram: '4 GB', gpu: 'Intel HD Graphics', disk: '1 GB' };

export const SEED_GAMES = [
  mk('bo6', 'Call of Duty: Black Ops 6', 'Activision', 'Treyarch / Raven Software', '2024-10-25', ['Shooter', 'Action'], 16000, 25, 78,
    { h1: 18, h2: 38, motif: 'slash' },
    { hero: true, tagline: 'An early-1990s espionage campaign, fast multiplayer and round-based Zombies in one license.',
      desc: 'An early-1990s espionage campaign, fast 6v6 multiplayer and round-based Zombies. One license, no region lock, and you pay the exact retail price.', specs: { ...BIG, disk: '120 GB' } }),
  mk('acs', "Assassin's Creed Shadows", 'Ubisoft', 'Ubisoft Quebec', '2025-03-20', ['Action', 'Adventure', 'RPG'], 16000, 30, 82,
    { h1: 350, h2: 20, motif: 'peaks' },
    { hero: true, tagline: 'Feudal Japan, two protagonists, one very large open world.',
      desc: 'An open-world action adventure in feudal Japan. Switch between a shinobi and a samurai, each with their own way of playing.', specs: { ...BIG, ram: '16 GB', gpu: 'GTX 1070 8 GB', disk: '115 GB' } }),
  mk('er', 'Elden Ring', 'Bandai Namco Entertainment', 'FromSoftware', '2022-02-25', ['RPG', 'Action'], 14000, 35, 92,
    { h1: 42, h2: 30, motif: 'rings' },
    { hero: true, tagline: 'Roam the Lands Between in a huge open-world action RPG.',
      desc: 'An open-world action RPG with deep build variety and demanding boss fights. Explore in any order.', specs: { ...MID, disk: '60 GB' } }),
  mk('bg3', "Baldur's Gate 3", 'Larian Studios', 'Larian Studios', '2023-08-03', ['RPG', 'Adventure'], 15000, 0, 96,
    { h1: 275, h2: 330, motif: 'rings' },
    { hero: true, tagline: 'A party-based RPG with branching choices, solo or co-op.',
      desc: 'A party-based RPG built on tabletop rules. Choices change the story, and you can play alone or with friends.', specs: { ...MID, ram: '8 GB', disk: '150 GB' } }),
  mk('fc25', 'EA SPORTS FC 25', 'Electronic Arts', 'EA Vancouver / EA Romania', '2024-09-27', ['Sports'], 15000, 40, 61,
    { h1: 150, h2: 190, motif: 'rings' },
    { featured: true, desc: 'Club and international football with licensed leagues, career mode and online seasons.', specs: { ...MID, disk: '100 GB' } }),
  mk('fh5', 'Forza Horizon 5', 'Xbox Game Studios', 'Playground Games', '2021-11-09', ['Racing'], 10500, 40, 94,
    { h1: 205, h2: 160, motif: 'chevrons' },
    { featured: true, desc: 'An open-world racing festival across a large, varied map with hundreds of cars to collect and tune.', specs: { ...MID, gpu: 'GTX 970 4 GB', disk: '110 GB' } }),
  mk('cp', 'Cyberpunk 2077', 'CD PROJEKT RED', 'CD PROJEKT RED', '2020-12-10', ['RPG', 'Action'], 9000, 65, 86,
    { h1: 300, h2: 185, motif: 'grid' },
    { featured: true, desc: 'An open-world RPG set in Night City, a neon megacity full of corporate intrigue and cybernetic upgrades.', specs: { ...MID, disk: '70 GB' } }),
  mk('hades', 'Hades', 'Supergiant Games', 'Supergiant Games', '2020-09-17', ['Indie', 'Action', 'RPG'], 7000, 40, 98,
    { h1: 355, h2: 12, motif: 'slash' },
    { featured: true, lowEnd: true, desc: 'A fast roguelike where you fight out of the underworld, picking up gifts from the gods on each run.', specs: { ...LOW, disk: '15 GB' } }),
  mk('stardew', 'Stardew Valley', 'ConcernedApe', 'ConcernedApe', '2016-02-26', ['Indie', 'Simulation'], 1500, 0, 98,
    { h1: 95, h2: 140, motif: 'pixels' },
    { featured: true, lowEnd: true, desc: 'Inherit a farm, grow crops, befriend the village and dig into the mines at your own pace.', specs: { ...LOW, disk: '500 MB' } }),
  mk('hk', 'Hollow Knight', 'Team Cherry', 'Team Cherry', '2017-02-24', ['Indie', 'Action', 'Adventure'], 1500, 50, 97,
    { h1: 225, h2: 250, motif: 'peaks' },
    { lowEnd: true, desc: 'A hand-drawn action adventure through a ruined insect kingdom of caves, bosses and secrets.', specs: { ...LOW, disk: '9 GB' } }),
  mk('celeste', 'Celeste', 'Maddy Makes Games', 'Maddy Makes Games', '2018-01-25', ['Indie', 'Action'], 1700, 60, 97,
    { h1: 330, h2: 200, motif: 'peaks' },
    { lowEnd: true, desc: 'A tight platformer about climbing a mountain, with an assist mode and plenty of fan-made maps.', specs: { ...LOW, disk: '1.2 GB' } }),
  mk('skyrim', 'Skyrim Special Edition', 'Bethesda Softworks', 'Bethesda Game Studios', '2016-10-28', ['RPG', 'Adventure'], 5500, 70, 93,
    { h1: 200, h2: 215, motif: 'peaks' },
    { desc: 'An open-world fantasy RPG with a huge mod scene and hundreds of hours of quests.', specs: { ...MID, ram: '8 GB', disk: '12 GB' } }),
  mk('w3', 'The Witcher 3: Wild Hunt', 'CD PROJEKT RED', 'CD PROJEKT RED', '2015-05-19', ['RPG', 'Adventure'], 3500, 80, 96,
    { h1: 8, h2: 45, motif: 'peaks' },
    { desc: 'A story-driven open-world RPG that follows monster hunter Geralt across a war-torn continent.', specs: { ...MID, gpu: 'GTX 770 2 GB', disk: '50 GB' } }),
  mk('rickshaw', 'Rickshaw Rush', 'Chai Break Studios', 'Chai Break Studios', '2025-08-14', ['Racing', 'Indie'], 1200, 20, 91,
    { h1: 160, h2: 55, motif: 'chevrons' },
    { lowEnd: true, local: true, desc: 'Weave a decorated rickshaw through packed city streets in short arcade races. Made by a Karachi indie team.', specs: { ...LOW, disk: '800 MB' } }),
  mk('dastaan', 'Dastaan', 'Mehrab Interactive', 'Mehrab Interactive', '2026-03-03', ['Adventure', 'Indie'], 1800, 0, 94,
    { h1: 28, h2: 320, motif: 'pixels' },
    { lowEnd: true, local: true, desc: 'A narrative adventure told through letters, radio plays and old family recipes. Made in Lahore.', specs: { ...LOW, disk: '1 GB' } }),
];

const md = (id, gameId, name, author, released, verified, downloads, size, ver, desc) => ({ id, gameId, name, author, released, verified, downloads, size, ver, desc });

export const SEED_MODS = [
  md('m1', 'skyrim', 'Ultra Textures Lite', 'HimalayaMods', '2025-02-11', true, 48210, 900, '2.1', '1K texture set tuned for 4 GB systems.'),
  md('m2', 'skyrim', 'Unofficial Patch Rebuild', 'PatchWorks', '2024-11-02', true, 91340, 45, '5.0', 'Community bug fixes, rebuilt from source.'),
  md('m3', 'skyrim', 'Lighting Overhaul', 'LumenTeam', '2025-07-19', true, 27650, 210, '1.4', 'Softer interiors and a darker night sky.'),
  md('m4', 'skyrim', 'Lahore Nights Armor Set', 'DesiCrafter', '2026-09-20', false, 1820, 160, '0.9', 'Embroidered armor set. Waiting for review.'),
  md('m5', 'skyrim', 'ScriptHook Lite', 'xeno_dev', '2026-10-30', false, 640, 8, '0.3', 'Extra script functions. Needs a code review.'),
  md('m6', 'cp', 'Streetwear Pack Vol. 1', 'NeoThread', '2025-04-08', true, 33100, 320, '1.2', 'Forty new jackets and sneakers.'),
  md('m7', 'cp', 'Low-spec Boost Config', 'FPSMonk', '2025-10-22', true, 58900, 1, '3.0', 'Config tweaks for low-end laptops.'),
  md('m8', 'cp', 'Photo Mode Plus', 'FrameGhost', '2026-08-02', false, 2410, 14, '0.7', 'More poses and filters. Waiting for review.'),
  md('m9', 'w3', 'HD Reworked Lite', 'RedwoodUI', '2024-12-12', true, 40220, 780, '2.0', 'Sharper textures without the VRAM cost.'),
  md('m10', 'w3', 'Quest Rebalance', 'BlackSun', '2026-06-14', false, 3390, 6, '0.5', 'Adjusts rewards and difficulty. Waiting for review.'),
  md('m11', 'er', 'Colorblind UI', 'AccessPlay', '2025-09-05', true, 15440, 12, '1.1', 'High-contrast icons and map markers.'),
  md('m12', 'er', 'Lobby Link Co-op', 'PartyForge', '2026-10-11', false, 5120, 25, '0.2', 'Peer-to-peer co-op helper. Waiting for review.'),
  md('m13', 'fh5', 'Karachi Plates Pack', 'SeaViewRacers', '2026-02-27', true, 8850, 40, '1.0', 'Local number plates for every car.'),
  md('m14', 'stardew', 'Desi Crops & Mithai', 'KisanCodes', '2025-05-30', true, 22710, 18, '1.6', 'New crops, recipes and festival stalls.'),
  md('m15', 'stardew', 'Bigger Backpack', 'ChestMaster', '2024-08-17', true, 67450, 2, '2.2', 'More inventory rows.'),
  md('m16', 'stardew', 'Auto-Sell Chest', 'lazyfarmer', '2026-10-01', false, 980, 1, '0.4', 'Sells items overnight. Waiting for review.'),
  md('m17', 'hk', 'Boss Rush Mode', 'VoidWalkr', '2025-03-14', true, 19200, 5, '1.0', 'Fight every boss back to back.'),
  md('m18', 'hk', 'Custom Charms Pack', 'ShellSmith', '2026-07-09', false, 1530, 3, '0.6', 'New charms. Waiting for review.'),
  md('m19', 'bg3', 'Dialogue Reader (Urdu subtitles)', 'Zubaan', '2026-01-22', true, 6120, 9, '1.3', 'Full Urdu subtitles for all dialogue.'),
  md('m20', 'bg3', 'Party Size 6', 'CampfireDev', '2026-09-03', false, 4770, 4, '0.8', 'Adds two party slots. Waiting for review.'),
  md('m21', 'celeste', 'Strawberry Jam Maps Vol. 2', 'SummitSet', '2025-06-06', true, 11080, 70, '2.0', 'Thirty fan-made levels.'),
  md('m22', 'celeste', 'Practice Assist+', 'DashMaster', '2026-11-04', false, 720, 2, '0.1', 'Checkpoints and a ghost replay. Waiting for review.'),
  md('m23', 'hades', 'Boon Tracker', 'Olympus.gg', '2025-12-01', true, 7340, 1, '1.2', 'Shows which boons you have left to find.'),
];

export const SEED_LIB = [
  { gameId: 'stardew', hours: 112, completion: 85, acquired: '2024-06-12', source: 'Store' },
  { gameId: 'skyrim', hours: 204, completion: 70, acquired: '2024-04-02', source: 'Store' },
  { gameId: 'celeste', hours: 14, completion: 100, acquired: '2024-09-03', source: 'Store' },
  { gameId: 'cp', hours: 86, completion: 62, acquired: '2025-01-19', source: 'Store' },
  { gameId: 'fh5', hours: 38, completion: 35, acquired: '2025-06-21', source: 'Preloved' },
];

export const SEED_LISTINGS = [
  { id: 'pl1', gameId: 'bo6', seller: 'ali_kx', since: '2023-05-02', completion: 100, hours: 41, price: 4500, listed: '2d ago' },
  { id: 'pl2', gameId: 'acs', seller: 'zainabplays', since: '2022-11-19', completion: 45, hours: 22, price: 9200, listed: '5h ago' },
  { id: 'pl3', gameId: 'fc25', seller: 'lahorigamer', since: '2021-08-30', completion: 100, hours: 130, price: 6350, listed: '1d ago' },
  { id: 'pl4', gameId: 'er', seller: 'samiullah_', since: '2020-02-14', completion: 100, hours: 160, price: 3700, listed: '3d ago' },
  { id: 'pl5', gameId: 'bg3', seller: 'mehwish.m', since: '2024-01-08', completion: 30, hours: 48, price: 6500, listed: '1w ago' },
  { id: 'pl6', gameId: 'hades', seller: 'noorulain', since: '2023-09-21', completion: 100, hours: 72, price: 1850, listed: '4d ago' },
  { id: 'pl7', gameId: 'cp', seller: 'dev_ahmed', since: '2021-03-11', completion: 100, hours: 120, price: 2400, listed: '6d ago' },
];

export const SEED_ORDERS = [
  { id: 'ORD-5T8K2P', ref: 'JC-4F9A2B71', method: 'JazzCash', gameId: 'skyrim', amount: 1650, kind: 'Store', date: '2024-04-02', status: 'PAID' },
  { id: 'ORD-9C3M7D', ref: 'NP-81D20AE4', method: 'NayaPay', gameId: 'stardew', amount: 1500, kind: 'Store', date: '2024-06-12', status: 'PAID' },
  { id: 'ORD-2Q6X1B', ref: 'JC-7B33C09F', method: 'JazzCash', gameId: 'celeste', amount: 680, kind: 'Store', date: '2024-09-03', status: 'PAID' },
  { id: 'ORD-6H1V4N', ref: 'NP-0AC95E12', method: 'NayaPay', gameId: 'cp', amount: 3150, kind: 'Store', date: '2025-01-19', status: 'PAID' },
  { id: 'ORD-3W7R9Z', ref: 'JC-C41E88D6', method: 'JazzCash', gameId: 'fh5', amount: 4800, kind: 'Preloved', date: '2025-06-21', status: 'PAID' },
];

export const SEED_LOG = [
  { t: '09:12:41', admin: 'Polarity', text: 'Verified mod "Boon Tracker"' },
  { t: '09:05:07', admin: 'Orbit', text: 'Added game "Dastaan" to the store' },
];

const U = (handle, name, role, since, trades = 0, hash = null) => ({ handle, name, role, since, trades, bans: 0, banned: false, reason: '', hash });
export const SEED_USERS = [
  U('Polarity', 'Polarity', 'admin', '2023-11-01', 0, H.Polarity),
  U('Orbit', 'Orbit', 'admin', '2023-11-01', 0, H.Orbit),
  U('ayaan_pk', 'Ayaan Khan', 'player', '2024-03-14', 3),
  U('ali_kx', 'Ali K.', 'player', '2023-05-02'),
  U('zainabplays', 'Zainab', 'player', '2022-11-19'),
  U('lahorigamer', 'Lahori Gamer', 'player', '2021-08-30'),
  U('samiullah_', 'Samiullah', 'player', '2020-02-14'),
  U('mehwish.m', 'Mehwish M.', 'player', '2024-01-08'),
  U('noorulain', 'Noorulain', 'player', '2023-09-21'),
  U('dev_ahmed', 'Ahmed', 'player', '2021-03-11'),
];
